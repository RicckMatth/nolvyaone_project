package main

import (
	"errors"
	"strings"
	"testing"
	"unsafe"
)

func TestNativeDrawItemLayout(t *testing.T) {
	d := drawItemState{}
	if unsafe.Sizeof(d) != 64 || unsafe.Offsetof(d.Window) != 24 || unsafe.Offsetof(d.Rect) != 40 {
		t.Fatalf("unexpected Win64 DRAWITEMSTRUCT: size %d, window %d, rect %d", unsafe.Sizeof(d), unsafe.Offsetof(d.Window), unsafe.Offsetof(d.Rect))
	}
}

func TestInstallAndStartDesktopSkipsStartupOnFailedInstall(t *testing.T) {
	for _, name := range []string{"", "installed.exe"} {
		r := installAndStartDesktop(func() (string, error) { return name, errors.New("falha") }, func(string) error {
			t.Fatal("startup must not change when installation or Start menu registration failed")
			return nil
		})
		if !strings.Contains(r.message(), "não alterado") {
			t.Fatalf("status did not separate installation and startup: %q", r.message())
		}
	}
}

func TestInstallAndStartDesktopReportsStartupFailureSeparately(t *testing.T) {
	r := installAndStartDesktop(func() (string, error) { return "installed.exe", nil }, func(path string) error {
		if path != "installed.exe" {
			t.Fatalf("autostart must use the installed executable, got %q", path)
		}
		return errors.New("registro indisponível")
	})
	if r.installErr != nil || r.startupErr == nil || !strings.Contains(r.message(), "Instalado no menu Iniciar") {
		t.Fatalf("incorrect result for partial success: %#v", r)
	}
}
func TestInstallAndStartDesktopReportsSuccess(t *testing.T) {
	r := installAndStartDesktop(func() (string, error) { return "installed.exe", nil }, func(string) error { return nil })
	if r.startupErr != nil || !strings.Contains(r.message(), "Seu vínculo foi mantido") {
		t.Fatalf("incorrect setup success: %#v", r)
	}
}

func TestFixedDesktopLayoutFitsScaledWorkingArea(t *testing.T) {
	for _, s := range []struct{ dpi, w, h int }{{96, 1280, 720}, {144, 1366, 728}, {192, 1920, 1030}, {288, 1920, 1030}, {96, 800, 580}} {
		scale := fitDesktopScale(s.dpi, s.w, s.h)
		if scale > s.dpi || scale*companionClientWidth/96+24 > s.w || scale*companionClientHeight/96+58 > s.h {
			t.Fatalf("layout clips at DPI %d, screen %dx%d, scale %d", s.dpi, s.w, s.h, scale)
		}
	}
}
