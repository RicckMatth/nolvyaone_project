package main

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"runtime"
	"strings"
	"syscall"
	"unsafe"
)

var (
	kernel = syscall.NewLazyDLL("kernel32.dll")
	shell  = syscall.NewLazyDLL("shell32.dll")
	user   = syscall.NewLazyDLL("user32.dll")
	crypt  = syscall.NewLazyDLL("crypt32.dll")
	adv    = syscall.NewLazyDLL("advapi32.dll")
)

type blob struct {
	Size uint32
	Data *byte
}

func dpapi(in []byte, decrypt bool) ([]byte, error) {
	if len(in) == 0 {
		return nil, errors.New("arquivo de configuração vazio")
	}
	before := blob{uint32(len(in)), &in[0]}
	var after blob
	proc := "CryptProtectData"
	if decrypt {
		proc = "CryptUnprotectData"
	}
	result, _, err := crypt.NewProc(proc).Call(uintptr(unsafe.Pointer(&before)), 0, 0, 0, 0, 1, uintptr(unsafe.Pointer(&after)))
	runtime.KeepAlive(in)
	if result == 0 {
		return nil, err
	}
	defer kernel.NewProc("LocalFree").Call(uintptr(unsafe.Pointer(after.Data)))
	return append([]byte(nil), unsafe.Slice(after.Data, int(after.Size))...), nil
}

func configPath() (string, error) {
	local := os.Getenv("LOCALAPPDATA")
	if !filepath.IsAbs(local) {
		return "", errors.New("LOCALAPPDATA não encontrado")
	}
	return filepath.Join(local, "Nolvya", "Deck Companion", "device.dat"), nil
}

func save(path string, cfg config) error {
	raw, err := json.Marshal(cfg)
	if err != nil {
		return err
	}
	out, err := dpapi(raw, false)
	if err != nil {
		return err
	}
	if err = os.MkdirAll(filepath.Dir(path), 0700); err != nil {
		return err
	}
	temp, err := os.CreateTemp(filepath.Dir(path), "device-*")
	if err != nil {
		return err
	}
	defer os.Remove(temp.Name())
	_, werr := temp.Write(out)
	cerr := temp.Close()
	if werr != nil {
		return werr
	}
	if cerr != nil {
		return cerr
	}
	return os.Rename(temp.Name(), path)
}

func readConfig(path string) (config, error) {
	var cfg config
	st, err := os.Stat(path)
	if err != nil {
		return cfg, err
	}
	if st.Size() > 65536 {
		return cfg, errors.New("configuração inválida")
	}
	in, err := os.ReadFile(path)
	if err != nil {
		return cfg, err
	}
	out, err := dpapi(in, true)
	if err != nil {
		return cfg, err
	}
	if err = json.Unmarshal(out, &cfg); err != nil {
		return cfg, err
	}
	if !hexToken.MatchString(cfg.Token) {
		return cfg, errors.New("credencial inválida")
	}
	return cfg, nil
}

func openShell(file, params string) error {
	verb := syscall.StringToUTF16Ptr("open")
	f, err := syscall.UTF16PtrFromString(file)
	if err != nil {
		return err
	}
	p, err := syscall.UTF16PtrFromString(params)
	if err != nil {
		return err
	}
	var arguments uintptr
	if params != "" {
		arguments = uintptr(unsafe.Pointer(p))
	}
	r, _, _ := shell.NewProc("ShellExecuteW").Call(0, uintptr(unsafe.Pointer(verb)), uintptr(unsafe.Pointer(f)), arguments, 0, 1)
	runtime.KeepAlive(p)
	if r <= 32 {
		return fmt.Errorf("Windows recusou a abertura (%d)", r)
	}
	return nil
}

type input struct {
	Type        uint32
	_           uint32
	VK, Scan    uint16
	Flags, Time uint32
	_           uint32
	Extra       uintptr
	_           [8]byte
}

func key(name string) error {
	codes := map[string][]uint16{"Ctrl+C": {0x11, 0x43}, "MediaPlayPause": {0xb3}, "VolumeMute": {0xad}, "VolumeDown": {0xae}, "VolumeUp": {0xaf}}
	seq := codes[name]
	if len(seq) == 0 {
		return errors.New("tecla indisponível")
	}
	if name == "Ctrl+C" {
		console := companionWindow
		front, _, _ := user.NewProc("GetForegroundWindow").Call()
		if front == 0 || front == console {
			return errors.New("nenhum aplicativo em foco")
		}
	}
	for _, vk := range []uintptr{0x10, 0x11, 0x12, 0x5b, 0x5c, uintptr(seq[len(seq)-1])} {
		state, _, _ := user.NewProc("GetAsyncKeyState").Call(vk)
		if state&0x8000 != 0 {
			return errors.New("teclas em uso no PC")
		}
	}
	var inputs []input
	for _, vk := range seq {
		inputs = append(inputs, input{Type: 1, VK: vk})
	}
	for i := len(seq) - 1; i >= 0; i-- {
		inputs = append(inputs, input{Type: 1, VK: seq[i], Flags: 2})
	}
	sent, _, _ := user.NewProc("SendInput").Call(uintptr(len(inputs)), uintptr(unsafe.Pointer(&inputs[0])), unsafe.Sizeof(inputs[0]))
	if sent != uintptr(len(inputs)) {
		return errors.New("o Windows bloqueou o atalho")
	}
	return nil
}

func launch(c command) error {
	switch c.Kind {
	case "web":
		return openShell(c.Target, "")
	case "key":
		return key(c.Target)
	case "app":
		switch c.Target {
		case "discord":
			p := filepath.Join(os.Getenv("LOCALAPPDATA"), "Discord", "Update.exe")
			if !filepath.IsAbs(p) {
				return errors.New("Discord não encontrado")
			}
			st, err := os.Stat(p)
			if err != nil || !st.Mode().IsRegular() {
				return errors.New("Discord não encontrado na instalação padrão")
			}
			return openShell(p, "--processStart Discord.exe")
		case "editor", "calculator":
			dir := make([]uint16, 32768)
			n, _, err := kernel.NewProc("GetSystemDirectoryW").Call(uintptr(unsafe.Pointer(&dir[0])), uintptr(len(dir)))
			if n == 0 || n >= uintptr(len(dir)) {
				return err
			}
			name := "notepad.exe"
			if c.Target == "calculator" {
				name = "calc.exe"
			}
			return openShell(filepath.Join(syscall.UTF16ToString(dir), name), "")
		}
	}
	return errors.New("ação não reconhecida")
}

func autorun(enable bool) error {
	path := syscall.StringToUTF16Ptr(`Software\Microsoft\Windows\CurrentVersion\Run`)
	label := syscall.StringToUTF16Ptr("NolvyaDeckCompanion")
	var handle uintptr
	result, _, _ := adv.NewProc("RegOpenKeyExW").Call(0x80000001, uintptr(unsafe.Pointer(path)), 0, 0x0002, uintptr(unsafe.Pointer(&handle)))
	if result != 0 {
		return syscall.Errno(result)
	}
	defer adv.NewProc("RegCloseKey").Call(handle)
	if enable {
		exe, err := companionAutorunBinary()
		if err != nil {
			return err
		}
		v, err := syscall.UTF16FromString(`"` + exe + `" --startup`)
		if err != nil {
			return err
		}
		result, _, _ = adv.NewProc("RegSetValueExW").Call(handle, uintptr(unsafe.Pointer(label)), 0, 1, uintptr(unsafe.Pointer(&v[0])), uintptr(len(v)*2))
	} else {
		result, _, _ = adv.NewProc("RegDeleteValueW").Call(handle, uintptr(unsafe.Pointer(label)))
		if result == 2 {
			return nil
		}
	}
	if result != 0 {
		return syscall.Errno(result)
	}
	return nil
}

func pcName() string {
	name, _ := os.Hostname()
	name = regexp.MustCompile("[^a-zA-Z0-9._ -]").ReplaceAllString(name, "-")
	name = strings.Trim(name, " ._-")
	if name == "" {
		name = "Meu PC"
	}
	if len(name) > 63 {
		name = name[:63]
	}
	return name
}

func newToken() (string, error) {
	var secret [32]byte
	if _, err := rand.Read(secret[:]); err != nil {
		return "", err
	}
	return hex.EncodeToString(secret[:]), nil
}

func verifyQR(a api, path string, cfg config) (config, int, error) {
	res, code, err := a.call(context.Background(), cfg.Token, map[string]string{"op": "probe"})
	if err != nil {
		return cfg, code, err
	}
	if !hexID.MatchString(res.Device) {
		return cfg, code, errors.New("pareamento não confirmado pelo servidor")
	}
	cfg.Paired = true
	cfg.QRPending = false
	if err := save(path, cfg); err != nil {
		return cfg, code, err
	}
	return cfg, code, nil
}

func redeem(a api, path string, cfg config) (config, error) {
	name := pcName()
	result, code, err := a.call(context.Background(), cfg.Token, map[string]string{"op": "redeem", "code": cfg.Pending, "name": name})
	if err != nil {
		if code == 410 || code == 422 || code == 409 {
			cfg.Pending = ""
			if e := save(path, cfg); e != nil {
				return cfg, e
			}
		}
		return cfg, err
	}
	if !hexID.MatchString(result.Device) {
		return cfg, errors.New("pareamento não confirmado pelo servidor")
	}
	cfg.Paired = true
	cfg.Pending = ""
	return cfg, save(path, cfg)
}
