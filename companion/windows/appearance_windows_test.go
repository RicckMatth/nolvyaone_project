package main

import (
	"testing"
	"unsafe"
)

func TestDrawItemWin64ABI(t *testing.T) {
	var d drawItemState
	if unsafe.Sizeof(d) != 64 || unsafe.Offsetof(d.Window) != 24 || unsafe.Offsetof(d.Rect) != 40 {
		t.Fatal("unexpected Win64 owner-drawn button message layout")
	}
}
