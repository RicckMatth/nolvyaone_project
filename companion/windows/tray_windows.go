package main

import (
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"syscall"
	"unsafe"
)

const (
	companionTrayCallback = 0x8001 // WM_APP + 1
	notifyAdd             = 0
	notifyModify          = 1
	notifyDelete          = 2
	notifySetVersion      = 4
	notifyMessage         = 1
	notifyIcon            = 2
	notifyTip             = 4
	notifyShowTip         = 0x80
	companionTrayID       = 1
	companionTrayVersion  = 4
	companionWindowClass  = "NolvyaDeckCompanionUI"
	companionActivate     = "Nolvya.DeckCompanion.Activate.V1"
	companionInstalledEXE = "Nolvya-Deck-Companion.exe"
)

type trayNotifyData struct {
	Size      uint32
	Window    uintptr
	ID        uint32
	Flags     uint32
	Callback  uint32
	Icon      uintptr
	Tip       [128]uint16
	State     uint32
	StateMask uint32
	Info      [256]uint16
	Version   uint32
	InfoTitle [64]uint16
	InfoFlags uint32
	GUID      syscall.GUID
	Balloon   uintptr
}

type companionTray struct {
	w, icon                   uintptr
	taskbarCreated, activate  uintptr
	ready, ownsIcon, version4 bool
	exiting                   bool
	lastTip                   string
	app                       *deckUI
}

func trayMessage(name string) uintptr {
	text := pstr(name)
	id, _, _ := user.NewProc("RegisterWindowMessageW").Call(ptr(text))
	runtime.KeepAlive(text)
	return id
}

func showRunningCompanion() bool {
	name := pstr(companionWindowClass)
	h, _, _ := user.NewProc("FindWindowW").Call(ptr(name), 0)
	runtime.KeepAlive(name)
	id := trayMessage(companionActivate)
	if h == 0 || id == 0 {
		return false
	}
	result, _, _ := user.NewProc("PostMessageW").Call(h, id, 0, 0)
	return result != 0
}

func newCompanionTray(h uintptr, app *deckUI) *companionTray {
	t := &companionTray{
		w: h, app: app, taskbarCreated: trayMessage("TaskbarCreated"),
		activate: trayMessage(companionActivate),
	}
	t.icon, t.ownsIcon = makeCompanionTrayIcon(app.instance)
	t.add()
	if t.icon != 0 {
		user.NewProc("SendMessageW").Call(h, 0x0080, 0, t.icon) // WM_SETICON / ICON_SMALL
		user.NewProc("SendMessageW").Call(h, 0x0080, 1, t.icon) // WM_SETICON / ICON_BIG
	}
	return t
}

func makeCompanionTrayIcon(instance uintptr) (uintptr, bool) {
	const side = 32
	// Classic Win32 AND/XOR masks, scanlines from bottom to top. The green
	// four-tile mark stays legible at the small default notification size.
	and := make([]byte, side*side/8)
	xor := make([]byte, side*side*4)
	for y := 0; y < side; y++ {
		for x := 0; x < side; x++ {
			row := side - 1 - y
			if x < 2 || y < 2 || x >= side-2 || y >= side-2 ||
				((x < 5 || x >= side-5) && (y < 5 || y >= side-5)) {
				and[row*(side/8)+x/8] |= 0x80 >> (x % 8)
				continue
			}
			p := (row*side + x) * 4
			darkX := (x >= 7 && x <= 13) || (x >= 18 && x <= 24)
			darkY := (y >= 7 && y <= 13) || (y >= 18 && y <= 24)
			if darkX && darkY {
				xor[p], xor[p+1], xor[p+2], xor[p+3] = 26, 37, 21, 255
			} else {
				xor[p], xor[p+1], xor[p+2], xor[p+3] = 154, 248, 184, 255
			}
		}
	}
	icon, _, _ := user.NewProc("CreateIcon").Call(instance, side, side, 1, 32,
		uintptr(unsafe.Pointer(&and[0])), uintptr(unsafe.Pointer(&xor[0])))
	runtime.KeepAlive(and)
	runtime.KeepAlive(xor)
	if icon != 0 {
		return icon, true
	}
	icon, _, _ = user.NewProc("LoadIconW").Call(0, 32512) // IDI_APPLICATION
	return icon, false
}

func (t *companionTray) notification(flags uint32, tip string) trayNotifyData {
	d := trayNotifyData{
		Window: t.w, ID: companionTrayID, Flags: flags,
		Callback: companionTrayCallback, Icon: t.icon,
	}
	d.Size = uint32(unsafe.Sizeof(d))
	copy(d.Tip[:], syscall.StringToUTF16(tip))
	return d
}

func trayNotify(action uintptr, data *trayNotifyData) bool {
	r, _, _ := shell.NewProc("Shell_NotifyIconW").Call(action, uintptr(unsafe.Pointer(data)))
	runtime.KeepAlive(data)
	return r != 0
}

func (t *companionTray) tip() string {
	switch {
	case t.app.paused:
		return "Nolvya Deck Companion • Pausado"
	case t.app.online:
		return "Nolvya Deck Companion • Online"
	case !t.app.cfg.Paired:
		return "Nolvya Deck Companion • Não vinculado"
	default:
		return "Nolvya Deck Companion • Reconectando"
	}
}

func (t *companionTray) add() {
	if t.icon == 0 || t.exiting {
		return
	}
	tip := t.tip()
	d := t.notification(notifyMessage|notifyIcon|notifyTip|notifyShowTip, tip)
	t.ready = trayNotify(notifyAdd, &d)
	if t.ready {
		d.Version = companionTrayVersion
		t.version4 = trayNotify(notifySetVersion, &d)
		t.lastTip = tip
	}
}

func (t *companionTray) refreshStatus() {
	if t == nil || !t.ready {
		return
	}
	tip := t.tip()
	if t.lastTip == tip {
		return
	}
	d := t.notification(notifyTip|notifyShowTip, tip)
	if trayNotify(notifyModify, &d) {
		t.lastTip = tip
	}
}

func (t *companionTray) remove() {
	if t.ready {
		d := t.notification(0, "")
		trayNotify(notifyDelete, &d)
	}
	t.ready = false
	if t.ownsIcon && t.icon != 0 {
		user.NewProc("DestroyIcon").Call(t.icon)
	}
	t.icon = 0
}

func (t *companionTray) hide() {
	if t != nil && t.ready {
		user.NewProc("ShowWindow").Call(t.w, swHide)
	}
}

func (t *companionTray) show() {
	minimized, _, _ := user.NewProc("IsIconic").Call(t.w)
	if minimized != 0 {
		user.NewProc("ShowWindow").Call(t.w, 9) // SW_RESTORE
	} else {
		user.NewProc("ShowWindow").Call(t.w, swShow)
	}
	user.NewProc("SetForegroundWindow").Call(t.w)
}

func (t *companionTray) handle(msg, w, l uintptr) bool {
	switch {
	case t.taskbarCreated != 0 && msg == t.taskbarCreated:
		t.ready = false
		t.add()
		return true
	case t.activate != 0 && msg == t.activate:
		t.show()
		return true
	case msg == 0x0010 && !t.exiting && t.ready: // WM_CLOSE
		t.hide()
		return true
	case msg == companionTrayCallback:
		if t.version4 && l>>16&0xffff != companionTrayID || !t.version4 && w != companionTrayID {
			return false
		}
		switch l & 0xffff {
		case 0x400, 0x401: // NIN_SELECT, NIN_KEYSELECT
			t.show()
		case 0x007b: // WM_CONTEXTMENU
			t.menu(int32(int16(w&0xffff)), int32(int16(w>>16&0xffff)))
		case 0x0202: // legacy WM_LBUTTONUP
			if !t.version4 {
				t.show()
			}
		case 0x0205: // legacy WM_RBUTTONUP
			if !t.version4 {
				t.menu(-1, -1)
			}
		}
		return true
	}
	return false
}

func (t *companionTray) menu(x, y int32) {
	const (
		cmdOpen = 1 + iota
		cmdSite
		cmdPause
		cmdExit
	)
	menu, _, _ := user.NewProc("CreatePopupMenu").Call()
	if menu == 0 {
		return
	}
	defer user.NewProc("DestroyMenu").Call(menu)
	appendItem := func(flags, id uintptr, label string) {
		s := pstr(label)
		user.NewProc("AppendMenuW").Call(menu, flags, id, ptr(s))
		runtime.KeepAlive(s)
	}
	appendItem(0, cmdOpen, "Abrir o Companion")
	appendItem(0, cmdSite, "Abrir o Nolvya One")
	if t.app.cfg.Paired {
		if t.app.paused {
			appendItem(0, cmdPause, "Retomar conexão")
		} else {
			appendItem(0, cmdPause, "Pausar conexão")
		}
	}
	appendItem(0x0800, 0, "") // MF_SEPARATOR
	appendItem(0, cmdExit, "Sair do Companion")
	user.NewProc("SetMenuDefaultItem").Call(menu, cmdOpen, 0)
	if x == -1 && y == -1 {
		var point winPoint
		user.NewProc("GetCursorPos").Call(uintptr(unsafe.Pointer(&point)))
		x, y = point.X, point.Y
	}
	user.NewProc("SetForegroundWindow").Call(t.w)
	choice, _, _ := user.NewProc("TrackPopupMenu").Call(menu, 0x0100|0x0080|0x0002,
		uintptr(x), uintptr(y), 0, t.w, 0) // TPM_RETURNCMD|TPM_NONOTIFY|TPM_RIGHTBUTTON
	user.NewProc("PostMessageW").Call(t.w, 0, 0, 0) // release the taskbar menu on cancel
	switch choice {
	case cmdOpen:
		t.show()
	case cmdSite:
		if err := openShell("https://nolvyaone.com.br/pulse.php", ""); err != nil {
			t.show()
			t.app.modify("Não foi possível abrir o site do Nolvya.")
		}
	case cmdPause:
		t.app.click(idPause)
		t.refreshStatus()
	case cmdExit:
		t.exiting = true
		user.NewProc("DestroyWindow").Call(t.w)
	}
}

func companionInstallPath() (string, error) {
	cfg, err := configPath()
	if err != nil {
		return "", err
	}
	return filepath.Join(filepath.Dir(cfg), companionInstalledEXE), nil
}

func companionInstalled() bool {
	file, err := companionInstallPath()
	if err != nil {
		return false
	}
	inf, err := os.Lstat(file)
	return err == nil && inf.Mode().IsRegular()
}

func companionAutorunBinary() (string, error) {
	if companionInstalled() {
		return companionInstallPath()
	}
	return os.Executable()
}

// installCompanionForUser is only called from an explicitly selected local UI
// action. It installs the same running binary, never fetches an update, leaves
// its Windows attachment metadata intact, and doesn't register auto startup.
func installCompanionForUser() (string, error) {
	source, err := os.Executable()
	if err != nil {
		return "", err
	}
	if !filepath.IsAbs(source) {
		return "", errors.New("não foi possível identificar esta cópia do Companion")
	}
	sourceInfo, err := os.Stat(source)
	if err != nil || !sourceInfo.Mode().IsRegular() {
		return "", errors.New("este executável não está acessível")
	}
	dest, err := companionInstallPath()
	if err != nil {
		return "", err
	}
	if err := os.MkdirAll(filepath.Dir(dest), 0700); err != nil {
		return "", err
	}
	installed, statErr := os.Lstat(dest)
	if statErr != nil && !errors.Is(statErr, os.ErrNotExist) {
		return "", statErr
	}
	if statErr == nil && !installed.Mode().IsRegular() {
		return "", errors.New("o destino da instalação não é um arquivo comum")
	}
	if installed == nil || !os.SameFile(sourceInfo, installed) {
		if err := replaceCompanionBinary(source, dest); err != nil {
			return "", err
		}
	}
	programs, err := companionProgramsFolder()
	if err != nil {
		return dest, fmt.Errorf("executável copiado, mas o menu Iniciar está indisponível: %w", err)
	}
	if err := os.MkdirAll(programs, 0700); err != nil {
		return dest, fmt.Errorf("executável copiado, mas não consegui abrir o menu Iniciar: %w", err)
	}
	shortcut := filepath.Join(programs, "Nolvya Deck Companion.lnk")
	if err := writeCompanionShortcut(dest, shortcut); err != nil {
		return dest, fmt.Errorf("executável copiado, mas o atalho do menu Iniciar falhou: %w", err)
	}
	return dest, nil
}

func replaceCompanionBinary(src, dst string) error {
	temp, err := os.CreateTemp(filepath.Dir(dst), "nolvya-install-*.exe")
	if err != nil {
		return err
	}
	name := temp.Name()
	defer os.Remove(name)
	if err := temp.Close(); err != nil {
		return err
	}
	pSrc, err := syscall.UTF16PtrFromString(src)
	if err != nil {
		return err
	}
	pTemp, err := syscall.UTF16PtrFromString(name)
	if err != nil {
		return err
	}
	pDst, err := syscall.UTF16PtrFromString(dst)
	if err != nil {
		return err
	}
	// CopyFileExW preserves the streams, including Zone.Identifier if present.
	ok, _, e := kernel.NewProc("CopyFileExW").Call(ptr(pSrc), ptr(pTemp), 0, 0, 0, 0)
	runtime.KeepAlive(pSrc)
	if ok == 0 {
		return e
	}
	ok, _, e = kernel.NewProc("MoveFileExW").Call(ptr(pTemp), ptr(pDst), 0x0001|0x0008)
	runtime.KeepAlive(pTemp)
	runtime.KeepAlive(pDst)
	if ok == 0 {
		return e
	}
	return nil
}

var companionOle = syscall.NewLazyDLL("ole32.dll")

func companionProgramsFolder() (string, error) {
	id := syscall.GUID{Data1: 0xa77f5d77, Data2: 0x2e2b, Data3: 0x44c3, Data4: [8]byte{0xa6, 0xa2, 0xab, 0xa6, 0x01, 0x05, 0x4a, 0x51}}
	var path *uint16
	result, _, _ := shell.NewProc("SHGetKnownFolderPath").Call(
		uintptr(unsafe.Pointer(&id)), 0, 0, uintptr(unsafe.Pointer(&path)))
	if path != nil {
		defer companionOle.NewProc("CoTaskMemFree").Call(ptr(path))
	}
	if int32(result) < 0 || path == nil {
		return "", fmt.Errorf("não recebi a pasta Programas (0x%08X)", uint32(result))
	}
	n := 0
	for n < 32768 && *(*uint16)(unsafe.Add(unsafe.Pointer(path), uintptr(n)*2)) != 0 {
		n++
	}
	if n == 32768 {
		return "", errors.New("pasta Programas inválida")
	}
	p := syscall.UTF16ToString(unsafe.Slice(path, n))
	if !filepath.IsAbs(p) {
		return "", errors.New("pasta Programas inválida")
	}
	return p, nil
}

type companionCOM struct {
	vtable *[32]uintptr
}

func writeCompanionShortcut(dest, shortcut string) error {
	if !filepath.IsAbs(dest) || !filepath.IsAbs(shortcut) || !strings.EqualFold(filepath.Ext(shortcut), ".lnk") {
		return errors.New("caminho do atalho inválido")
	}
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()

	hr, _, _ := companionOle.NewProc("CoInitializeEx").Call(0, 2)
	if uint32(hr) == 0 || uint32(hr) == 1 {
		defer companionOle.NewProc("CoUninitialize").Call()
	} else if uint32(hr) != 0x80010106 { // Existing COM apartment (RPC_E_CHANGED_MODE)
		return fmt.Errorf("Windows não inicializou a criação do atalho (0x%08X)", uint32(hr))
	}
	tail := [8]byte{0xc0, 0, 0, 0, 0, 0, 0, 0x46}
	clsid := syscall.GUID{Data1: 0x00021401, Data4: tail}
	iidLink := syscall.GUID{Data1: 0x000214f9, Data4: tail}
	iidPersist := syscall.GUID{Data1: 0x0000010b, Data4: tail}
	var link, persist *companionCOM
	hr, _, _ = companionOle.NewProc("CoCreateInstance").Call(
		uintptr(unsafe.Pointer(&clsid)), 0, 1, uintptr(unsafe.Pointer(&iidLink)), uintptr(unsafe.Pointer(&link)))
	if int32(hr) < 0 || link == nil {
		return fmt.Errorf("Windows recusou o atalho (0x%08X)", uint32(hr))
	}
	defer syscall.SyscallN(link.vtable[2], uintptr(unsafe.Pointer(link))) // IUnknown::Release
	path := pstr(dest)
	hr, _, _ = syscall.SyscallN(link.vtable[20], uintptr(unsafe.Pointer(link)), uintptr(unsafe.Pointer(path))) // IShellLinkW::SetPath
	runtime.KeepAlive(path)
	if int32(hr) < 0 {
		return fmt.Errorf("Windows recusou o destino do atalho (0x%08X)", uint32(hr))
	}
	desc := pstr("Nolvya Deck Companion para Windows")
	syscall.SyscallN(link.vtable[7], uintptr(unsafe.Pointer(link)), uintptr(unsafe.Pointer(desc))) // IShellLinkW::SetDescription
	runtime.KeepAlive(desc)
	hr, _, _ = syscall.SyscallN(link.vtable[0], uintptr(unsafe.Pointer(link)), uintptr(unsafe.Pointer(&iidPersist)), uintptr(unsafe.Pointer(&persist)))
	runtime.KeepAlive(&persist)
	if int32(hr) < 0 || persist == nil {
		return fmt.Errorf("Windows recusou salvar o atalho (0x%08X)", uint32(hr))
	}
	defer syscall.SyscallN(persist.vtable[2], uintptr(unsafe.Pointer(persist))) // IUnknown::Release
	shortcutPath := pstr(shortcut)
	hr, _, _ = syscall.SyscallN(persist.vtable[6], uintptr(unsafe.Pointer(persist)), uintptr(unsafe.Pointer(shortcutPath)), 1) // IPersistFile::Save
	runtime.KeepAlive(shortcutPath)
	if int32(hr) < 0 {
		return fmt.Errorf("Windows não gravou o atalho (0x%08X)", uint32(hr))
	}
	return nil
}
