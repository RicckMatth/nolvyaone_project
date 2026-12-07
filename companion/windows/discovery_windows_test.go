package main

import (
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
	"unsafe"
)

func TestPackagedAppIDValidation(t *testing.T) {
	for _, good := range []string{"Microsoft.WindowsCalculator_8wekyb3d8bbwe!App", "Microsoft.WindowsNotepad_8wekyb3d8bbwe!App", "SpotifyAB.SpotifyMusic_zpdnekdrzrea0!Spotify"} {
		if !safePackageChoice(good) {
			t.Fatalf("rejected packaged app %q", good)
		}
	}
	for _, bad := range []string{"Microsoft.WindowsTerminal_8wekyb3d8bbwe!App", "Microsoft.DesktopAppInstaller_8wekyb3d8bbwe!App", "Microsoft.WindowsCalculator_8wekyb3d8bbwe!App!two", "Windows.foo", "https://example.org", "Example.Package_0000000000000!App --other"} {
		if safePackageChoice(bad) {
			t.Fatalf("accepted excluded app or invalid id %q", bad)
		}
	}
}
func TestDiscoveryDeduplicatesCanonicalTarget(t *testing.T) {
	actual := sortAndDedupeChoices([]programChoice{{"Z Program", "program", `C:\Apps\Example.exe`}, {"A Program", "program", `C:\apps\example.EXE`}, {"Notepad", "program", "builtin:editor"}}, map[string]bool{})
	if want := []string{"A Program", "Notepad"}; !reflect.DeepEqual([]string{actual[0].Name, actual[1].Name}, want) || len(actual) != len(want) {
		t.Fatalf("unexpected catalogue: %v", actual)
	}
	if name := cleanDiscoveryName("Nolvya Deck Companion"); name != "" {
		t.Fatalf("Companion itself listed: %q", name)
	}
	long := strings.Repeat("á", 43)
	if n := len([]rune(cleanDiscoveryName(long))); n != 40 {
		t.Fatalf("friendly name limit %v", n)
	}
}
func TestDiscoveryCOMABIAndStartMenuLink(t *testing.T) {
	if unsafe.Sizeof(discoveryPropertyValue{}) != 24 || unsafe.Offsetof(discoveryPropertyValue{}.data) != 8 || unsafe.Sizeof(discoveryKey{}) != 20 {
		t.Fatal("unexpected Windows PROPVARIANT/PROPERTYKEY ABI")
	}
	target := filepath.Join(os.Getenv("SystemRoot"), "System32", "notepad.exe")
	target, err := localProgram(target)
	if err != nil {
		t.Skipf("system Notepad is not available: %v", err)
	}
	link := filepath.Join(t.TempDir(), "Editor.lnk")
	if err = writeCompanionShortcut(target, link); err != nil {
		t.Fatal(err)
	}
	var result string
	if !withDiscoveryCOM(func() { result = discoveryLinkedProgram(link) }) {
		t.Fatal("could not initialize COM")
	}
	if !strings.EqualFold(result, target) {
		t.Fatalf("wrong start menu target: %q (%q)", result, target)
	}
}
