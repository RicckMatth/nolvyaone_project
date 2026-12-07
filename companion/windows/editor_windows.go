package main

import (
	"context"
	"errors"
	"fmt"
	"path/filepath"
	"runtime"
	"strings"
	"syscall"
	"time"
	"unsafe"
)

const (
	idEditor      = 120
	idInstall     = 121
	idLocalList   = 122
	idTargetList  = 123
	idNewLocal    = 124
	idSaveLocal   = 125
	idDeleteLocal = 126
	idTestLocal   = 127
	idPickLocal   = 128
	idNameLocal   = 129
	idIconLocal   = 130
	idURLLocal    = 131
	idSyncLocal   = 132
	idNameLabel   = 133
	idActionLabel = 134
	idURLLabel    = 135
	idIconLabel   = 136
)

type editorState struct {
	open     bool
	saved    int
	choices  []programChoice
	controls map[int]uintptr
}

func queryText(h uintptr) string {
	var data [1200]uint16
	user.NewProc("GetWindowTextW").Call(h, uintptr(unsafe.Pointer(&data[0])), uintptr(len(data)))
	return strings.TrimSpace(syscall.UTF16ToString(data[:]))
}
func localMessage(h uintptr, msg, w, l uintptr) int {
	r, _, _ := user.NewProc("SendMessageW").Call(h, msg, w, l)
	return int(r)
}
func addToWinList(h, msg uintptr, label string) {
	name := pstr(label)
	user.NewProc("SendMessageW").Call(h, msg, 0, ptr(name))
	runtime.KeepAlive(name)
}

func (u *deckUI) editorControls() {
	ed := &u.editor
	ed.saved = -1
	ed.controls = make(map[int]uintptr)
	add := func(id int, h uintptr) { ed.controls[id] = h }
	caption := func(id, x, y, w int, text string) { add(id, u.create("STATIC", text, 0x40000000, id, x, y, w, 18)) }
	add(idLocalList, u.create("LISTBOX", "", 0x40A10001, idLocalList, 228, 209, 162, 176))
	add(idNewLocal, u.button(idNewLocal, 228, 401, 82, 39, "Novo"))
	add(idDeleteLocal, u.button(idDeleteLocal, 317, 401, 73, 39, "Excluir"))
	caption(idNameLabel, 424, 181, 278, "Nome do atalho")
	add(idNameLocal, u.create("EDIT", "", 0x40810080, idNameLocal, 424, 202, 281, 30))
	caption(idActionLabel, 424, 241, 278, "Programa instalado ou ação")
	add(idTargetList, u.create("COMBOBOX", "", 0x40210003, idTargetList, 424, 264, 182, 240))
	add(idPickLocal, u.button(idPickLocal, 613, 263, 92, 31, "Procurar…"))
	caption(idURLLabel, 424, 302, 278, "Endereço do site (HTTPS)")
	add(idURLLocal, u.create("EDIT", "", 0x40810080, idURLLocal, 424, 324, 281, 30))
	caption(idIconLabel, 424, 354, 278, "Link do ícone (HTTPS, opcional)")
	add(idIconLocal, u.create("EDIT", "", 0x40810080, idIconLocal, 424, 376, 281, 30))
	add(idSaveLocal, u.button(idSaveLocal, 424, 420, 75, 36, "Salvar"))
	add(idTestLocal, u.button(idTestLocal, 506, 420, 94, 36, "Testar no PC"))
	add(idSyncLocal, u.button(idSyncLocal, 607, 420, 98, 36, "Sincronizar"))
	localMessage(ed.controls[idNameLocal], 0xc5, 40, 0)
	localMessage(ed.controls[idIconLocal], 0xc5, 500, 0)
	localMessage(ed.controls[idURLLocal], 0xc5, 500, 0)
}

func (u *deckUI) showEditor() {
	ed := &u.editor
	ed.open = !ed.open
	if ed.open {
		if ed.choices == nil {
			ed.choices = localProgramChoices()
		}
		u.refreshEditor(-1)
		u.modify("Escolha um app, personalize o ícone e salve o atalho.")
	} else {
		u.modify("Voltou à conexão. Os atalhos salvos continuam disponíveis no Deck.")
	}
	u.adjust()
}

func (u *deckUI) refreshEditor(sel int) {
	ed := &u.editor
	ed.saved = sel
	list := ed.controls[idLocalList]
	localMessage(list, 0x0184, 0, 0)
	for _, v := range u.cfg.Shortcuts {
		addToWinList(list, 0x0180, v.Name)
	}
	if sel >= 0 {
		localMessage(list, 0x0186, uintptr(sel), 0)
	}
	v := localShortcut{}
	if sel >= 0 && sel < len(u.cfg.Shortcuts) {
		v = u.cfg.Shortcuts[sel]
	}
	setText(ed.controls[idNameLocal], v.Name)
	setText(ed.controls[idIconLocal], v.Icon)
	url := ""
	if v.Kind == "website" {
		url = v.Value
	}
	setText(ed.controls[idURLLocal], url)
	selected := 0
	if v.Kind != "" {
		selected = -1
		for i, c := range ed.choices {
			if c.Kind == v.Kind && (c.Kind == "website" || c.Value == v.Value) {
				selected = i
				break
			}
		}
		if selected < 0 {
			ed.choices = append(ed.choices, programChoice{filepath.Base(v.Value), v.Kind, v.Value})
			selected = len(ed.choices) - 1
		}
	}
	u.loadChoices(selected)
	u.adjust()
}
func (u *deckUI) loadChoices(selected int) {
	ed := &u.editor
	h := ed.controls[idTargetList]
	localMessage(h, 0x014b, 0, 0)
	for _, v := range ed.choices {
		addToWinList(h, 0x0143, v.Name)
	}
	localMessage(h, 0x014e, uintptr(selected), 0)
}
func (u *deckUI) choice() programChoice {
	ed := &u.editor
	idx := localMessage(ed.controls[idTargetList], 0x0147, 0, 0)
	if idx < 0 || idx >= len(ed.choices) {
		return programChoice{}
	}
	return ed.choices[idx]
}
func (u *deckUI) syncCatalog() {
	if u.busy || !u.cfg.Paired {
		return
	}
	entries, token := shortcutCatalog(u.cfg.Shortcuts), u.cfg.Token
	u.catalogNext = time.Now().Add(24 * time.Second)
	u.catalogDirty = false
	u.launchOp("catalog", func() operResult {
		r, c, e := u.a.call(context.Background(), token, map[string]any{"op": "catalog_sync", "entries": entries})
		return operResult{api: r, code: c, err: e}
	})
}
func (u *deckUI) editorClick(id int) {
	ed := &u.editor
	switch id {
	case idNewLocal:
		u.refreshEditor(-1)
		user.NewProc("SetFocus").Call(ed.controls[idNameLocal])
	case idPickLocal:
		selected := chooseInstalledFile(u.h)
		if selected == "" {
			return
		}
		path, err := localProgram(selected)
		if err != nil {
			u.modify(err.Error())
			return
		}
		label := filepath.Base(path)
		label = strings.TrimSuffix(label, filepath.Ext(label))
		ed.choices = append(ed.choices, programChoice{label, "program", path})
		u.loadChoices(len(ed.choices) - 1)
		if queryText(ed.controls[idNameLocal]) == "" {
			setText(ed.controls[idNameLocal], label)
		}
		u.adjust()
	case idDeleteLocal:
		if ed.saved < 0 || ed.saved >= len(u.cfg.Shortcuts) {
			return
		}
		if !askWindows(u.h, "Excluir atalho", "Remover o atalho do PC e da lista publicada? Um botão que já usa esse atalho deixará de funcionar.") {
			return
		}
		next := u.cfg
		next.Shortcuts = append(append([]localShortcut{}, u.cfg.Shortcuts[:ed.saved]...), u.cfg.Shortcuts[ed.saved+1:]...)
		if err := save(u.path, next); err != nil {
			u.modify("Não foi possível remover o atalho.")
			return
		}
		u.cfg = next
		u.catalogDirty = true
		u.catalogNext = time.Time{}
		u.refreshEditor(-1)
		u.syncCatalog()
		u.modify("Atalho removido neste PC. Os botões antigos não executarão a ação.")
	case idSyncLocal:
		u.catalogDirty = true
		u.catalogNext = time.Time{}
		u.syncCatalog()
		u.modify("Sincronizando os atalhos deste PC com o Nolvya…")
	case idTestLocal, idSaveLocal:
		v, e := u.editorValue()
		if e != nil {
			u.modify(e.Error())
			return
		}
		if id == idTestLocal {
			if (v.Kind == "website" && !u.cfg.Web) || (v.Kind == "media" && !u.cfg.Keys) {
				u.modify("Habilite esta categoria no Companion antes de testar.")
				return
			}
			if err := launchLocal(v); err != nil {
				u.modify(err.Error())
			} else {
				u.modify("O Windows aceitou a ação.")
			}
			return
		}
		cfg := u.cfg
		cfg.Shortcuts = append([]localShortcut{}, u.cfg.Shortcuts...)
		sel := ed.saved
		if sel < 0 {
			if len(cfg.Shortcuts) >= maxShortcuts {
				u.modify("Limite de 24 atalhos por PC.")
				return
			}
			cfg.Shortcuts = append(cfg.Shortcuts, v)
			sel = len(cfg.Shortcuts) - 1
		} else {
			cfg.Shortcuts[sel] = v
		}
		if err := save(u.path, cfg); err != nil {
			u.modify("Não foi possível salvar o atalho neste PC.")
			return
		}
		u.cfg = cfg
		u.catalogDirty = true
		u.catalogNext = time.Time{}
		u.refreshEditor(sel)
		u.syncCatalog()
		u.modify("Atalho salvo neste PC. Publicando no seu painel do Nolvya…")
	}
}
func (u *deckUI) editorValue() (localShortcut, error) {
	ed := &u.editor
	chosen := u.choice()
	name := queryText(ed.controls[idNameLocal])
	if name == "" {
		name = chosen.Name
	}
	if len([]rune(name)) > 40 {
		return localShortcut{}, errors.New("Use um nome de até 40 caracteres.")
	}
	icon := queryText(ed.controls[idIconLocal])
	value := chosen.Value
	if chosen.Kind == "website" {
		value = queryText(ed.controls[idURLLocal])
	}
	if chosen.Kind == "program" && !strings.HasPrefix(value, "builtin:") && !strings.HasPrefix(value, "package:") {
		valid, err := localProgram(value)
		if err != nil {
			return localShortcut{}, err
		}
		value = valid
	}
	v := localShortcut{Name: name, Kind: chosen.Kind, Value: value, Icon: icon}
	if ed.saved >= 0 && ed.saved < len(u.cfg.Shortcuts) {
		v.ID = u.cfg.Shortcuts[ed.saved].ID
	} else {
		token, err := newToken()
		if err != nil {
			return v, err
		}
		v.ID = token[:32]
	}
	return v, validShortcut(v)
}
func askWindows(parent uintptr, title, message string) bool {
	t, m := pstr(title), pstr(message)
	value, _, _ := user.NewProc("MessageBoxW").Call(parent, ptr(m), ptr(t), 0x00000124)
	runtime.KeepAlive(t)
	runtime.KeepAlive(m)
	return value == 6
}
func (u *deckUI) adjustEditor() {
	ed := &u.editor
	for id, h := range ed.controls {
		visible := ed.open && ((id != idURLLocal && id != idURLLabel) || u.choice().Kind == "website")
		u.show(h, visible)
		if visible {
			u.enable(h, (id != idSyncLocal || !u.busy) && (id != idDeleteLocal || ed.saved >= 0))
		}
	}
}
func (u *deckUI) drawEditor(hdc uintptr) {
	u.panel(hdc, 214, 148, 188, 317, 16, deckSurface, deckBorder)
	u.panel(hdc, 411, 148, 309, 317, 16, deckSurface, deckBorder)
	u.write(hdc, 228, 168, 163, 20, "ATALHOS SALVOS", u.small, deckAccent)
	u.write(hdc, 228, 189, 163, 17, fmt.Sprintf("%02d / %02d NESTE PC", len(u.cfg.Shortcuts), maxShortcuts), u.small, deckQuiet)
	u.write(hdc, 424, 159, 281, 18, "DETALHES DO ATALHO", u.small, deckAccent)
	if u.choice().Kind != "website" {
		u.write(hdc, 424, 302, 279, 42, "Escolha na lista ou localize um programa já instalado neste PC.", u.small, deckQuiet)
	}
}
