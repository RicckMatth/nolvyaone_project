package main

import (
	"errors"
	"path/filepath"
	"runtime"
	"strings"
	"syscall"
	"unsafe"
)

var (
	deckCanvas  = rgb(12, 17, 16)
	deckRail    = rgb(17, 24, 21)
	deckSurface = rgb(22, 32, 27)
	deckBorder  = rgb(50, 69, 59)
	deckAccent  = rgb(184, 248, 154)
	deckText    = rgb(239, 246, 240)
	deckQuiet   = rgb(179, 198, 187)
	deckWarning = rgb(251, 200, 137)
)

// The layout is fixed in DIPs. Use the largest scale that fits the Windows
// work area so high-DPI displays do not push the control row off-screen.
func fitDesktopScale(dpi, width, height int) int {
	if width <= 0 || height <= 0 {
		return dpi
	}
	w := (width - 24) * 96 / companionClientWidth
	h := (height - 58) * 96 / companionClientHeight
	return max(48, min(dpi, w, h))
}

type desktopSetupResult struct {
	path                   string
	installErr, startupErr error
}

func installAndStartDesktop(install func() (string, error), enable func(string) error) desktopSetupResult {
	path, err := install()
	if err != nil || path == "" {
		return desktopSetupResult{path: path, installErr: err}
	}
	return desktopSetupResult{path: path, startupErr: enable(path)}
}

func (r desktopSetupResult) message() string {
	switch {
	case r.installErr != nil && r.path != "":
		return "O executável foi copiado, mas o atalho do menu Iniciar falhou. Início automático não alterado."
	case r.installErr != nil || r.path == "":
		return "A instalação não foi concluída. Início automático não alterado."
	case r.startupErr != nil:
		return "Instalado no menu Iniciar. O Windows recusou o início automático. Você ainda pode abrir o Companion manualmente."
	default:
		return "Instalado. O Companion abrirá na bandeja quando você entrar no Windows. Seu vínculo foi mantido."
	}
}

// Register only the just-installed executable, never the portable copy in
// Downloads. HKCU keeps this setting scoped to the consenting Windows user.
func enableInstalledDesktopStartup(installed string) error {
	expected, err := companionInstallPath()
	if err != nil {
		return err
	}
	if !strings.EqualFold(filepath.Clean(installed), filepath.Clean(expected)) || !companionInstalled() {
		return errors.New("a cópia instalada do Companion não está disponível")
	}
	keyPath, name := pstr(`Software\Microsoft\Windows\CurrentVersion\Run`), pstr("NolvyaDeckCompanion")
	var key uintptr
	code, _, _ := adv.NewProc("RegOpenKeyExW").Call(0x80000001, ptr(keyPath), 0, 0x0002, uintptr(unsafe.Pointer(&key)))
	runtime.KeepAlive(keyPath)
	if code != 0 {
		return syscall.Errno(code)
	}
	defer adv.NewProc("RegCloseKey").Call(key)
	command, err := syscall.UTF16FromString(`"` + expected + `" --startup`)
	if err != nil {
		return err
	}
	code, _, _ = adv.NewProc("RegSetValueExW").Call(key, ptr(name), 0, 1, uintptr(unsafe.Pointer(&command[0])), uintptr(len(command)*2))
	runtime.KeepAlive(name)
	runtime.KeepAlive(command)
	if code != 0 {
		return syscall.Errno(code)
	}
	return nil
}

func showDesktopSetupProblem(owner uintptr, result desktopSetupResult) {
	err := result.installErr
	if err == nil {
		err = result.startupErr
	}
	if err == nil {
		return
	}
	title := pstr("Configuração do Companion")
	message := pstr(result.message() + "\n\nDetalhe: " + err.Error())
	user.NewProc("MessageBoxW").Call(owner, ptr(message), ptr(title), 0x10)
	runtime.KeepAlive(title)
	runtime.KeepAlive(message)
}

// Win64 DRAWITEMSTRUCT. Keep the system button semantics while painting a
// Nolvya surface, including disabled, pressed and keyboard-focus states.
type drawItemState struct {
	ControlType, ID, Index, Action, State uint32
	Window, DC                            uintptr
	Rect                                  winRect
	ItemData                              uintptr
}

func (u *deckUI) round(hdc uintptr, r winRect, radius int32, fill, edge uintptr) {
	brush, _, _ := gdi.NewProc("CreateSolidBrush").Call(fill)
	pen, _, _ := gdi.NewProc("CreatePen").Call(0, 1, edge)
	ob, _, _ := gdi.NewProc("SelectObject").Call(hdc, brush)
	op, _, _ := gdi.NewProc("SelectObject").Call(hdc, pen)
	gdi.NewProc("RoundRect").Call(hdc, uintptr(r.Left), uintptr(r.Top), uintptr(r.Right), uintptr(r.Bottom), uintptr(radius), uintptr(radius))
	gdi.NewProc("SelectObject").Call(hdc, op)
	gdi.NewProc("SelectObject").Call(hdc, ob)
	gdi.NewProc("DeleteObject").Call(pen)
	gdi.NewProc("DeleteObject").Call(brush)
}
func (u *deckUI) panel(hdc uintptr, x, y, w, h, r int, fill, edge uintptr) {
	u.round(hdc, winRect{u.px(x), u.px(y), u.px(x + w), u.px(y + h)}, u.px(r), fill, edge)
}
func (u *deckUI) drawButton(lParam uintptr) bool {
	if lParam == 0 {
		return false
	}
	var d drawItemState
	kernel.NewProc("RtlMoveMemory").Call(uintptr(unsafe.Pointer(&d)), lParam, unsafe.Sizeof(d))
	if d.ControlType != 4 || d.DC == 0 || d.Window == 0 {
		return false
	}
	u.sawCustomButton = true
	bg, edge, fg := rgb(26, 37, 31), deckBorder, deckText
	selected := (d.ID == idOverview && !u.editor.open) || (d.ID == idEditor && u.editor.open)
	if selected {
		bg, edge, fg = rgb(36, 56, 43), rgb(96, 130, 105), deckAccent
	}
	primary := d.ID == idInstall || d.ID == idSaveLocal || d.ID == idNew || d.ID == idInventory && !u.cfg.ShareInventory
	if primary {
		bg, edge, fg = deckAccent, deckAccent, rgb(20, 38, 24)
	}
	if d.State&1 != 0 {
		bg = rgb(47, 64, 54)
		edge = rgb(128, 158, 143)
		fg = rgb(239, 246, 239)
	}
	if d.State&(0x2|0x4) != 0 {
		bg, edge, fg = rgb(29, 36, 34), rgb(52, 64, 57), rgb(132, 151, 139)
	}
	r := d.Rect
	r.Right--
	r.Bottom--
	u.round(d.DC, r, u.px(12), bg, edge)
	if d.State&0x10 != 0 && d.State&0x0200 == 0 {
		fr := winRect{r.Left + u.px(3), r.Top + u.px(3), r.Right - u.px(3), r.Bottom - u.px(3)}
		user.NewProc("DrawFocusRect").Call(d.DC, uintptr(unsafe.Pointer(&fr)))
	}
	text := pstr(queryText(d.Window))
	r.Left += u.px(8)
	r.Right -= u.px(8)
	old, _, _ := gdi.NewProc("SelectObject").Call(d.DC, u.buttonFont)
	gdi.NewProc("SetBkMode").Call(d.DC, 1)
	gdi.NewProc("SetTextColor").Call(d.DC, fg)
	flags := uintptr(0x1 | 0x4 | 0x20 | 0x800 | 0x8000)
	if d.ID == idInstall {
		flags = 0x1 | 0x10 | 0x800 // center, word-break, no prefix
		m := r
		user.NewProc("DrawTextW").Call(d.DC, ptr(text), ^uintptr(0), uintptr(unsafe.Pointer(&m)), flags|0x400)
		r.Top += max(0, (r.Bottom-r.Top-(m.Bottom-m.Top))/2)
	}
	user.NewProc("DrawTextW").Call(d.DC, ptr(text), ^uintptr(0), uintptr(unsafe.Pointer(&r)), flags)
	runtime.KeepAlive(text)
	gdi.NewProc("SelectObject").Call(d.DC, old)
	return true
}
func (u *deckUI) controlsColor(hdc uintptr) uintptr {
	gdi.NewProc("SetBkMode").Call(hdc, 2)
	gdi.NewProc("SetBkColor").Call(hdc, deckSurface)
	gdi.NewProc("SetTextColor").Call(hdc, deckText)
	return u.inputBrush
}
func setDarkCaption(hwnd uintptr) {
	dll := syscall.NewLazyDLL("dwmapi.dll").NewProc("DwmSetWindowAttribute")
	if dll.Find() != nil {
		return
	}
	value := int32(1)
	dll.Call(hwnd, 20, uintptr(unsafe.Pointer(&value)), 4)
}
