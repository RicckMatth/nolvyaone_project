package main

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"runtime"
	"sort"
	"strings"
	"syscall"
	"unicode"
	"unsafe"
)

const packageChoicePrefix = "package:"

// An AUMID for an installed package has the form <family>!<application>.
// Treat classic Win32 AUMIDs and file/protocol references as different types.
var packageChoiceRE = regexp.MustCompile(`(?i)^[a-z0-9][a-z0-9.-]{2,49}_[a-z0-9]{13}![a-z0-9][a-z0-9.-]{0,63}$`)
var discoveryOle = syscall.NewLazyDLL("ole32.dll")

type discoveryCOM struct{ table *[32]uintptr }
type discoveryKey struct {
	format syscall.GUID
	id     uint32
}
type discoveryPropertyValue struct {
	valueType, reserved1, reserved2, reserved3 uint16
	data                                       *uint16
	extra                                      uintptr
}

var (
	discoveryShellTail      = [8]byte{0xc0, 0, 0, 0, 0, 0, 0, 0x46}
	discoveryPrograms       = syscall.GUID{Data1: 0xa77f5d77, Data2: 0x2e2b, Data3: 0x44c3, Data4: [8]byte{0xa6, 0xa2, 0xab, 0xa6, 0x01, 0x05, 0x4a, 0x51}}
	discoveryCommonPrograms = syscall.GUID{Data1: 0x0139d44e, Data2: 0x6afe, Data3: 0x49f2, Data4: [8]byte{0x86, 0x90, 0x3d, 0xaf, 0xca, 0xe6, 0xff, 0xb8}}
	discoveryAppsFolder     = syscall.GUID{Data1: 0x1e87508d, Data2: 0x89c2, Data3: 0x42f0, Data4: [8]byte{0x8a, 0x7e, 0x64, 0x5a, 0x0f, 0x50, 0xca, 0x58}}
	discoveryShellFolderIID = syscall.GUID{Data1: 0x000214e6, Data4: discoveryShellTail}
	discoveryShellLinkCLSID = syscall.GUID{Data1: 0x00021401, Data4: discoveryShellTail}
	discoveryShellLinkIID   = syscall.GUID{Data1: 0x000214f9, Data4: discoveryShellTail}
	discoveryPersistIID     = syscall.GUID{Data1: 0x0000010b, Data4: discoveryShellTail}
	discoveryStoreIID       = syscall.GUID{Data1: 0x886d8eeb, Data2: 0x8cf2, Data3: 0x4446, Data4: [8]byte{0x8d, 0x02, 0xcd, 0xba, 0x1d, 0xbd, 0xcf, 0x99}}
	discoveryAppIDKey       = discoveryKey{syscall.GUID{Data1: 0x9f4c2855, Data2: 0x9f79, Data3: 0x4b39, Data4: [8]byte{0xa8, 0xd0, 0xe1, 0xd4, 0x2d, 0xe1, 0xd5, 0xf3}}, 5}
	discoveryActivateCLSID  = syscall.GUID{Data1: 0x45ba127d, Data2: 0x10a8, Data3: 0x46ea, Data4: [8]byte{0x8a, 0xb7, 0x56, 0xea, 0x90, 0x78, 0x94, 0x3c}}
	discoveryActivateIID    = syscall.GUID{Data1: 0x2e941141, Data2: 0x7f97, Data3: 0x4756, Data4: [8]byte{0xba, 0x1d, 0x9d, 0xec, 0xde, 0x89, 0x4a, 0x3d}}
)

func withDiscoveryCOM(run func()) bool {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	h, _, _ := discoveryOle.NewProc("CoInitializeEx").Call(0, 2)
	if int32(h) >= 0 {
		defer discoveryOle.NewProc("CoUninitialize").Call()
	} else if uint32(h) != 0x80010106 {
		return false
	}
	run()
	return true
}

func discoveryRelease(c *discoveryCOM) {
	if c != nil {
		syscall.SyscallN(c.table[2], uintptr(unsafe.Pointer(c)))
	}
}
func discoveryFree(p unsafe.Pointer) {
	if p != nil {
		discoveryOle.NewProc("CoTaskMemFree").Call(uintptr(p))
	}
}
func discoveryReadWide(p *uint16, maximum int) string {
	if p == nil {
		return ""
	}
	var n int
	for n < maximum && *(*uint16)(unsafe.Add(unsafe.Pointer(p), n*2)) != 0 {
		n++
	}
	if n == maximum {
		return ""
	}
	return syscall.UTF16ToString(unsafe.Slice(p, n))
}
func discoveryNewCOM(class, iid *syscall.GUID, context uintptr) *discoveryCOM {
	var c *discoveryCOM
	h, _, _ := discoveryOle.NewProc("CoCreateInstance").Call(uintptr(unsafe.Pointer(class)), 0, context, uintptr(unsafe.Pointer(iid)), uintptr(unsafe.Pointer(&c)))
	if int32(h) < 0 {
		return nil
	}
	return c
}

func safePackageChoice(id string) bool {
	if !packageChoiceRE.MatchString(id) {
		return false
	}
	key := strings.ToLower(id)
	for _, blocked := range []string{
		"windowsterminal", "powershell", "windowscommand", "windowsdefender", "sechealthui", "mstsc", "remotedesktop", "desktopappinstaller", "winget",
		"windows.settings", "immersivecontrolpanel", "systemsettings", "registryeditor", "controlpanel", "devhome",
	} {
		if strings.Contains(key, blocked) {
			return false
		}
	}
	return true
}
func cleanDiscoveryName(name string) string {
	name = strings.TrimSpace(strings.Map(func(r rune) rune {
		if unicode.IsControl(r) || unicode.Is(unicode.Cf, r) {
			return -1
		}
		return r
	}, name))
	lower := strings.ToLower(name)
	if strings.Contains(lower, "uninstall") || strings.Contains(lower, "desinstalar") || strings.Contains(lower, "companion") && strings.Contains(lower, "nolvya") {
		return ""
	}
	runes := []rune(name)
	if len(runes) > 40 {
		name = strings.TrimSpace(string(runes[:40]))
	}
	return name
}

// Only scan folders provided by Windows, on fixed local disks, and never
// resolve a shell link using IShellLink::Resolve. Resolve can cause searches,
// network access, or user prompts for targets that are no longer installed.
func discoveryStartRoot(id *syscall.GUID) string {
	var p *uint16
	h, _, _ := shell.NewProc("SHGetKnownFolderPath").Call(uintptr(unsafe.Pointer(id)), 0, 0, uintptr(unsafe.Pointer(&p)))
	defer discoveryFree(unsafe.Pointer(p))
	if int32(h) < 0 {
		return ""
	}
	path := filepath.Clean(discoveryReadWide(p, 32768))
	volume := filepath.VolumeName(path)
	if len(volume) != 2 || volume[1] != ':' || !filepath.IsAbs(path) {
		return ""
	}
	drive := pstr(volume + `\`)
	driveType, _, _ := kernel.NewProc("GetDriveTypeW").Call(ptr(drive))
	runtime.KeepAlive(drive)
	if driveType != 3 {
		return ""
	}
	resolved, err := filepath.EvalSymlinks(path)
	if err != nil || !strings.EqualFold(resolved, path) {
		return ""
	}
	return path
}
func discoveryLinkedProgram(path string) string {
	link := discoveryNewCOM(&discoveryShellLinkCLSID, &discoveryShellLinkIID, 1)
	if link == nil {
		return ""
	}
	defer discoveryRelease(link)
	var file *discoveryCOM
	h, _, _ := syscall.SyscallN(link.table[0], uintptr(unsafe.Pointer(link)), uintptr(unsafe.Pointer(&discoveryPersistIID)), uintptr(unsafe.Pointer(&file)))
	if int32(h) < 0 || file == nil {
		return ""
	}
	defer discoveryRelease(file)
	n := pstr(path)
	h, _, _ = syscall.SyscallN(file.table[5], uintptr(unsafe.Pointer(file)), ptr(n), 0)
	runtime.KeepAlive(n)
	if int32(h) < 0 {
		return ""
	}
	// Ignore links that require arguments. Never persist or execute their arguments.
	args := make([]uint16, 32768)
	h, _, _ = syscall.SyscallN(link.table[10], uintptr(unsafe.Pointer(link)), uintptr(unsafe.Pointer(&args[0])), uintptr(len(args)))
	if int32(h) < 0 || args[0] != 0 {
		return ""
	}
	target := make([]uint16, 32768)
	h, _, _ = syscall.SyscallN(link.table[3], uintptr(unsafe.Pointer(link)), uintptr(unsafe.Pointer(&target[0])), uintptr(len(target)), 0, 4) // SLGP_RAWPATH
	if int32(h) < 0 {
		return ""
	}
	pathValue := syscall.UTF16ToString(target)
	if strings.Contains(pathValue, "%") {
		source := pstr(pathValue)
		expanded := make([]uint16, 32768)
		count, _, _ := kernel.NewProc("ExpandEnvironmentStringsW").Call(ptr(source), uintptr(unsafe.Pointer(&expanded[0])), uintptr(len(expanded)))
		runtime.KeepAlive(source)
		if count == 0 || count > uintptr(len(expanded)) {
			return ""
		}
		pathValue = syscall.UTF16ToString(expanded)
	}
	resolved, err := localProgram(pathValue)
	if err != nil {
		return ""
	}
	return resolved
}
func discoverStartPrograms() []programChoice {
	var out []programChoice
	count := 0
	for _, id := range []*syscall.GUID{&discoveryPrograms, &discoveryCommonPrograms} {
		root := discoveryStartRoot(id)
		if root == "" {
			continue
		}
		_ = filepath.WalkDir(root, func(path string, d fs.DirEntry, err error) error {
			if err != nil {
				return nil
			}
			count++
			if count > 8192 || len(out) >= 1024 {
				return fs.SkipAll
			}
			rel, err := filepath.Rel(root, path)
			if err != nil {
				return nil
			}
			if path != root {
				info, e := os.Lstat(path)
				if e != nil {
					return nil
				}
				attrs, _ := info.Sys().(*syscall.Win32FileAttributeData)
				if info.Mode()&os.ModeSymlink != 0 || (attrs != nil && attrs.FileAttributes&0x400 != 0) {
					if d.IsDir() {
						return fs.SkipDir
					}
					return nil
				}
			}
			if d.IsDir() {
				if strings.Count(rel, `\`) >= 6 {
					return fs.SkipDir
				}
				return nil
			}
			if !strings.EqualFold(filepath.Ext(path), ".lnk") {
				return nil
			}
			info, e := d.Info()
			if e != nil || !info.Mode().IsRegular() || info.Size() > 262144 {
				return nil
			}
			label := cleanDiscoveryName(strings.TrimSuffix(filepath.Base(path), filepath.Ext(path)))
			if label == "" {
				return nil
			}
			target := discoveryLinkedProgram(path)
			if target != "" {
				out = append(out, programChoice{label, "program", target})
			}
			return nil
		})
	}
	return out
}

func discoverPackagedPrograms() []programChoice {
	var folderID unsafe.Pointer
	h, _, _ := shell.NewProc("SHGetKnownFolderIDList").Call(uintptr(unsafe.Pointer(&discoveryAppsFolder)), 0, 0, uintptr(unsafe.Pointer(&folderID)))
	defer discoveryFree(folderID)
	if int32(h) < 0 || folderID == nil {
		return nil
	}
	var desktop, folder, enumerator *discoveryCOM
	h, _, _ = shell.NewProc("SHGetDesktopFolder").Call(uintptr(unsafe.Pointer(&desktop)))
	if int32(h) < 0 || desktop == nil {
		return nil
	}
	defer discoveryRelease(desktop)
	h, _, _ = syscall.SyscallN(desktop.table[5], uintptr(unsafe.Pointer(desktop)), uintptr(folderID), 0, uintptr(unsafe.Pointer(&discoveryShellFolderIID)), uintptr(unsafe.Pointer(&folder)))
	if int32(h) < 0 || folder == nil {
		return nil
	}
	defer discoveryRelease(folder)
	h, _, _ = syscall.SyscallN(folder.table[4], uintptr(unsafe.Pointer(folder)), 0, 0x40, uintptr(unsafe.Pointer(&enumerator))) // SHCONTF_NONFOLDERS
	if int32(h) < 0 || enumerator == nil {
		return nil
	}
	defer discoveryRelease(enumerator)
	var out []programChoice
	for i := 0; i < 1536; i++ {
		var child unsafe.Pointer
		h, _, _ = syscall.SyscallN(enumerator.table[3], uintptr(unsafe.Pointer(enumerator)), 1, uintptr(unsafe.Pointer(&child)), 0)
		if uint32(h) != 0 || child == nil {
			break
		}
		full, _, _ := shell.NewProc("ILCombine").Call(uintptr(folderID), uintptr(child))
		discoveryFree(child)
		if full == 0 {
			continue
		}
		if choice, ok := readDiscoveredPackage(full); ok {
			out = append(out, choice)
		}
		shell.NewProc("ILFree").Call(full)
	}
	return out
}
func discoveryNameFromIDList(pidl, form uintptr, limit int) string {
	var display *uint16
	h, _, _ := shell.NewProc("SHGetNameFromIDList").Call(pidl, form, uintptr(unsafe.Pointer(&display)))
	defer discoveryFree(unsafe.Pointer(display))
	if int32(h) < 0 {
		return ""
	}
	return discoveryReadWide(display, limit)
}
func discoveryAppIDFromStore(pidl uintptr) string {
	var store *discoveryCOM
	h, _, _ := shell.NewProc("SHGetPropertyStoreFromIDList").Call(pidl, 0, uintptr(unsafe.Pointer(&discoveryStoreIID)), uintptr(unsafe.Pointer(&store)))
	if int32(h) < 0 || store == nil {
		return ""
	}
	defer discoveryRelease(store)
	var value discoveryPropertyValue
	h, _, _ = syscall.SyscallN(store.table[5], uintptr(unsafe.Pointer(store)), uintptr(unsafe.Pointer(&discoveryAppIDKey)), uintptr(unsafe.Pointer(&value)))
	defer discoveryOle.NewProc("PropVariantClear").Call(uintptr(unsafe.Pointer(&value)))
	if int32(h) < 0 || value.valueType != 31 || value.data == nil {
		return ""
	} // VT_LPWSTR
	return discoveryReadWide(value.data, 256)
}
func readDiscoveredPackage(pidl uintptr) (programChoice, bool) {
	id := discoveryAppIDFromStore(pidl)
	if id == "" {
		id = discoveryNameFromIDList(pidl, 0x80018001, 256)
	} // SIGDN_PARENTRELATIVEPARSING
	if !safePackageChoice(id) {
		return programChoice{}, false
	}
	name := cleanDiscoveryName(discoveryNameFromIDList(pidl, 0, 512)) // SIGDN_NORMALDISPLAY
	return programChoice{name, "program", packageChoicePrefix + id}, name != ""
}

func discoverWindowsApps() []programChoice {
	var out []programChoice
	withDiscoveryCOM(func() {
		out = append(discoverStartPrograms(), discoverPackagedPrograms()...)
	})
	seen := map[string]bool{}
	out = sortAndDedupeChoices(out, seen)
	return out
}
func sortAndDedupeChoices(choices []programChoice, seen map[string]bool) []programChoice {
	sort.SliceStable(choices, func(i, j int) bool { return strings.ToLower(choices[i].Name) < strings.ToLower(choices[j].Name) })
	out := choices[:0]
	for _, v := range choices {
		key := strings.ToLower(v.Value)
		if key == "" || seen[key] {
			continue
		}
		seen[key] = true
		out = append(out, v)
	}
	return out
}

// Start Menu links always become validated absolute .exe choices instead of
// launchable .lnk files. Only packaged apps need this separate native launcher.
func launchDiscoveredApp(value string) (handled bool, err error) {
	if !strings.HasPrefix(value, packageChoicePrefix) {
		return false, nil
	}
	id := strings.TrimPrefix(value, packageChoicePrefix)
	if !safePackageChoice(id) {
		return true, errors.New("Aplicativo do Windows inválido.")
	}
	err = errors.New("O aplicativo não está mais disponível para este usuário.")
	initialized := withDiscoveryCOM(func() {
		installed := false
		for _, candidate := range discoverPackagedPrograms() {
			if candidate.Value == value {
				installed = true
				break
			}
		}
		if !installed {
			return
		}
		manager := discoveryNewCOM(&discoveryActivateCLSID, &discoveryActivateIID, 4)
		if manager == nil {
			err = errors.New("O Windows não disponibilizou a ativação de apps.")
			return
		}
		defer discoveryRelease(manager)
		discoveryOle.NewProc("CoAllowSetForegroundWindow").Call(uintptr(unsafe.Pointer(manager)), 0)
		var pid uint32
		n := pstr(id)
		h, _, _ := syscall.SyscallN(manager.table[3], uintptr(unsafe.Pointer(manager)), ptr(n), 0, 0, uintptr(unsafe.Pointer(&pid)))
		runtime.KeepAlive(n)
		if int32(h) < 0 {
			err = fmt.Errorf("O Windows não abriu o aplicativo (0x%08X).", uint32(h))
			return
		}
		err = nil
	})
	if !initialized {
		return true, errors.New("Não foi possível inicializar os aplicativos do Windows.")
	}
	return true, err
}
