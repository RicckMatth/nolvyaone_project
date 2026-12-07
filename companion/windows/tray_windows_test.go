package main

import (
	"os"
	"path/filepath"
	"testing"
	"unsafe"
)

func TestTrayNotificationABI(t *testing.T) {
	n := trayNotifyData{}
	// Windows 64-bit layout (amd64 and ARM64) used by Shell_NotifyIconW.
	if got := unsafe.Sizeof(n); got != 976 {
		t.Errorf("NOTIFYICONDATAW size = %d, want 976", got)
	}
	if unsafe.Offsetof(n.Icon) != 32 || unsafe.Offsetof(n.Tip) != 40 ||
		unsafe.Offsetof(n.Version) != 816 || unsafe.Offsetof(n.Balloon) != 968 {
		t.Error("NOTIFYICONDATAW field offsets do not match the 64-bit Win32 ABI")
	}
}

func TestCompanionWritesRealStartMenuShortcut(t *testing.T) {
	binary, err := os.Executable()
	if err != nil {
		t.Fatal(err)
	}
	link := filepath.Join(t.TempDir(), "Nolvya Deck Companion.lnk")
	if err := writeCompanionShortcut(binary, link); err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile(link)
	if err != nil {
		t.Fatal(err)
	}
	if len(data) < 76 || data[0] != 0x4c || data[1] != 0 || data[2] != 0 || data[3] != 0 {
		t.Fatal("Windows did not produce a valid Shell Link header")
	}
}

func TestCompanionInstallPathPreservesConfig(t *testing.T) {
	t.Setenv("LOCALAPPDATA", t.TempDir())
	cfg, err := configPath()
	if err != nil {
		t.Fatal(err)
	}
	exe, err := companionInstallPath()
	if err != nil {
		t.Fatal(err)
	}
	if filepath.Dir(exe) != filepath.Dir(cfg) || exe == cfg || filepath.Base(exe) != companionInstalledEXE {
		t.Fatalf("unexpected install path %q for config %q", exe, cfg)
	}
	if companionInstalled() {
		t.Fatal("must not report installed before the EXE exists")
	}
}

func TestCompanionBinaryCopyKeepsExistingZoneMetadata(t *testing.T) {
	dir := t.TempDir()
	source, target := filepath.Join(dir, "downloaded.exe"), filepath.Join(dir, "installed.exe")
	if err := os.WriteFile(source, []byte("companion test data"), 0600); err != nil {
		t.Fatal(err)
	}
	zone := []byte("[ZoneTransfer]\r\nZoneId=3\r\n")
	// Windows NTFS supports this stream. Let systems without ADS still verify
	// the ordinary file replacement without marking a spurious failure.
	hasZone := os.WriteFile(source+":Zone.Identifier", zone, 0600) == nil
	if err := os.WriteFile(target, []byte("old test binary"), 0600); err != nil {
		t.Fatal(err)
	}
	if err := replaceCompanionBinary(source, target); err != nil {
		t.Fatal(err)
	}
	raw, err := os.ReadFile(target)
	if err != nil || string(raw) != "companion test data" {
		t.Fatalf("unexpected copied binary: %q, %v", raw, err)
	}
	if hasZone {
		if data, err := os.ReadFile(target + ":Zone.Identifier"); err != nil || string(data) != string(zone) {
			t.Fatalf("installer did not preserve the attachment zone: %q, %v", data, err)
		}
	}
}
