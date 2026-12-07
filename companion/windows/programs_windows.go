package main

import (
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"sort"
	"strings"
	"syscall"
	"unsafe"
)

func localProgram(path string) (string, error) {
	path = filepath.Clean(path)
	volume := filepath.VolumeName(path)
	if len(volume) != 2 || volume[1] != ':' || !filepath.IsAbs(path) || !strings.EqualFold(filepath.Ext(path), ".exe") || strings.ContainsAny(path[len(volume):], ":\"*?<>|") {
		return "", errors.New("Escolha um arquivo .exe instalado em um disco local.")
	}
	drive := pstr(volume + `\`)
	ty, _, _ := kernel.NewProc("GetDriveTypeW").Call(ptr(drive))
	if ty != 3 {
		return "", errors.New("O programa precisa estar em um disco fixo local.")
	}
	resolved, err := filepath.EvalSymlinks(path)
	if err != nil || !strings.EqualFold(filepath.Clean(resolved), path) {
		return "", errors.New("Não é permitido usar um caminho redirecionado.")
	}
	denied := map[string]bool{"cmd.exe": true, "powershell.exe": true, "powershell_ise.exe": true, "pwsh.exe": true, "wscript.exe": true, "cscript.exe": true, "mshta.exe": true, "rundll32.exe": true, "regsvr32.exe": true, "reg.exe": true, "schtasks.exe": true, "taskschd.exe": true, "mmc.exe": true, "wt.exe": true, "windowsterminal.exe": true, "bash.exe": true, "wsl.exe": true, "python.exe": true, "pythonw.exe": true, "node.exe": true, "msiexec.exe": true, "control.exe": true, "conhost.exe": true}
	for _, part := range strings.Split(strings.ToLower(path), `\`) {
		if part == "temp" || part == "downloads" || part == "temporary internet files" {
			return "", errors.New("Selecione um programa instalado, não um executável baixado ou temporário.")
		}
	}
	name := strings.ToLower(filepath.Base(path))
	if denied[name] || strings.Contains(name, "uninstall") || name == "setup.exe" || strings.HasPrefix(name, "unins") {
		return "", errors.New("O Deck não ativa terminais, scripts, instaladores ou ferramentas do sistema.")
	}
	st, err := os.Stat(path)
	if err != nil || !st.Mode().IsRegular() {
		return "", errors.New("O programa não está mais disponível neste PC.")
	}
	return path, nil
}

func registryText(k syscall.Handle) string {
	var typ, n uint32
	if syscall.RegQueryValueEx(k, nil, nil, &typ, nil, &n) != nil || n < 2 || n > 65536 || (typ != 1 && typ != 2) {
		return ""
	}
	raw := make([]uint16, (n+1)/2)
	if syscall.RegQueryValueEx(k, nil, nil, &typ, (*byte)(unsafe.Pointer(&raw[0])), &n) != nil {
		return ""
	}
	val := strings.Trim(strings.TrimSpace(syscall.UTF16ToString(raw)), `"`)
	if typ == 2 {
		in := pstr(val)
		out := make([]uint16, 32768)
		copied, _, _ := kernel.NewProc("ExpandEnvironmentStringsW").Call(ptr(in), uintptr(unsafe.Pointer(&out[0])), uintptr(len(out)))
		if copied == 0 || copied > uintptr(len(out)) {
			return ""
		}
		val = syscall.UTF16ToString(out)
	}
	return val
}
func localProgramChoices() []programChoice {
	choices := []programChoice{{"Discord", "program", "builtin:discord"}, {"Bloco de Notas", "program", "builtin:editor"}, {"Calculadora", "program", "builtin:calculator"}, {"Abrir site HTTPS", "website", ""}, {"Mídia · Reproduzir / pausar", "media", "MediaPlayPause"}, {"Mídia · Aumentar volume", "media", "VolumeUp"}, {"Mídia · Diminuir volume", "media", "VolumeDown"}, {"Mídia · Silenciar", "media", "VolumeMute"}}
	friendly := map[string]string{"chrome.exe": "Google Chrome", "msedge.exe": "Microsoft Edge", "firefox.exe": "Firefox", "steam.exe": "Steam", "obs64.exe": "OBS Studio", "excel.exe": "Microsoft Excel", "winword.exe": "Microsoft Word", "code.exe": "Visual Studio Code", "vlc.exe": "VLC", "spotify.exe": "Spotify", "epicgameslauncher.exe": "Epic Games Launcher"}
	seen := map[string]bool{}
	var installed []programChoice
	regpath := pstr(`SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths`)
	for _, root := range []syscall.Handle{syscall.HKEY_CURRENT_USER, syscall.HKEY_LOCAL_MACHINE} {
		for _, view := range []uint32{0x100, 0x200} {
			var h syscall.Handle
			if syscall.RegOpenKeyEx(root, regpath, 0, 0x20019|view, &h) != nil {
				continue
			}
			for i := uint32(0); i < 768; i++ {
				var name [256]uint16
				size := uint32(len(name))
				if syscall.RegEnumKeyEx(h, i, &name[0], &size, nil, nil, nil, nil) != nil {
					break
				}
				var item syscall.Handle
				if syscall.RegOpenKeyEx(h, &name[0], 0, 0x20019, &item) != nil {
					continue
				}
				value := registryText(item)
				_ = syscall.RegCloseKey(item)
				path, err := localProgram(value)
				if err != nil {
					continue
				}
				key := strings.ToLower(path)
				if seen[key] {
					continue
				}
				seen[key] = true
				base := filepath.Base(path)
				label := friendly[strings.ToLower(base)]
				if label == "" {
					label = strings.TrimSuffix(base, filepath.Ext(base))
				}
				installed = append(installed, programChoice{label, "program", path})
			}
			_ = syscall.RegCloseKey(h)
		}
	}
	sort.Slice(installed, func(i, j int) bool { return strings.ToLower(installed[i].Name) < strings.ToLower(installed[j].Name) })
	for _, a := range discoverWindowsApps() {
		key := strings.ToLower(a.Value)
		if !seen[key] {
			seen[key] = true
			installed = append(installed, a)
		}
	}
	sort.SliceStable(installed, func(i, j int) bool { return strings.ToLower(installed[i].Name) < strings.ToLower(installed[j].Name) })
	return append(choices, installed...)
}
func launchLocal(v localShortcut) error {
	switch v.Kind {
	case "program":
		if handled, err := launchDiscoveredApp(v.Value); handled {
			return err
		}
		switch v.Value {
		case "builtin:discord", "builtin:editor", "builtin:calculator":
			return launch(command{Kind: "app", Target: strings.TrimPrefix(v.Value, "builtin:")})
		}
		path, err := localProgram(v.Value)
		if err != nil {
			return err
		}
		// No shell or arguments; a website can only reference an existing local approval by ID.
		cmd := exec.Command(path)
		cmd.Dir = filepath.Dir(path)
		if err = cmd.Start(); err != nil {
			return err
		}
		return cmd.Process.Release()
	case "website":
		return launch(command{Kind: "web", Target: v.Value})
	case "media":
		return launch(command{Kind: "key", Target: v.Value})
	}
	return errors.New("Atalho não disponível.")
}

type openFileName struct {
	Size                         uint32
	Owner, Instance              uintptr
	Filter, CustomFilter         *uint16
	MaxCustomFilter, FilterIndex uint32
	File                         *uint16
	MaxFile                      uint32
	FileTitle                    *uint16
	MaxFileTitle                 uint32
	InitialDir, Title            *uint16
	Flags                        uint32
	FileOffset, FileExtension    uint16
	DefaultExt                   *uint16
	CustData, Hook               uintptr
	TemplateName                 *uint16
	Reserved                     uintptr
	ReservedValue, FlagsEx       uint32
}

func chooseInstalledFile(owner uintptr) string {
	var data [32768]uint16
	filter := syscall.StringToUTF16("Programas do Windows")
	filter = append(filter, syscall.StringToUTF16("*.exe")...)
	filter = append(filter, 0)
	dialog := openFileName{Owner: owner, Filter: &filter[0], File: &data[0], MaxFile: uint32(len(data)), Title: pstr("Escolher um programa instalado"), Flags: 0x00080000 | 0x00001000 | 0x00000800 | 0x00000008 | 0x02000000}
	dialog.Size = uint32(unsafe.Sizeof(dialog))
	ok, _, _ := syscall.NewLazyDLL("comdlg32.dll").NewProc("GetOpenFileNameW").Call(uintptr(unsafe.Pointer(&dialog)))
	if ok == 0 {
		return ""
	}
	return syscall.UTF16ToString(data[:])
}
