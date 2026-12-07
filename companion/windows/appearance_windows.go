package main

import (
	"runtime"
	"syscall"
	"unsafe"
)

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
	bg, edge, fg := rgb(26, 33, 32), rgb(61, 75, 70), rgb(234, 242, 235)
	primary := d.ID == idEditor || d.ID == idSaveLocal || d.ID == idNew || d.ID == idInventory && !u.cfg.ShareInventory
	if primary {
		bg, edge, fg = rgb(184, 248, 154), rgb(184, 248, 154), rgb(20, 38, 24)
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
	user.NewProc("DrawTextW").Call(d.DC, ptr(text), ^uintptr(0), uintptr(unsafe.Pointer(&r)), 0x1|0x4|0x20|0x800|0x8000)
	runtime.KeepAlive(text)
	gdi.NewProc("SelectObject").Call(d.DC, old)
	return true
}
func (u *deckUI) controlsColor(hdc uintptr) uintptr {
	gdi.NewProc("SetBkMode").Call(hdc, 2)
	gdi.NewProc("SetBkColor").Call(hdc, rgb(21, 29, 27))
	gdi.NewProc("SetTextColor").Call(hdc, rgb(233, 243, 234))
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
