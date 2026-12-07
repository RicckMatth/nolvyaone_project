package main

import (
	"context"
	"errors"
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
	ed.controls = map[int]uintptr{
		idLocalList:   u.create("LISTBOX", "", 0x40A10001, idLocalList, 31, 212, 203, 192),
		idTargetList:  u.create("COMBOBOX", "", 0x40210003, idTargetList, 255, 261, 219, 240),
		idNameLocal:   u.create("EDIT", "", 0x40810080, idNameLocal, 255, 211, 321, 30),
		idIconLocal:   u.create("EDIT", "", 0x40810080, idIconLocal, 255, 357, 321, 30),
		idURLLocal:    u.create("EDIT", "", 0x40810080, idURLLocal, 255, 311, 321, 30),
		idNewLocal:    u.button(idNewLocal, 31, 404, 100, 30, "Novo atalho"),
		idDeleteLocal: u.button(idDeleteLocal, 137, 404, 97, 30, "Excluir"),
		idPickLocal:   u.button(idPickLocal, 483, 258, 93, 31, "Procurar…"),
		idSaveLocal:   u.button(idSaveLocal, 255, 399, 110, 35, "Salvar"),
		idTestLocal:   u.button(idTestLocal, 371, 399, 85, 35, "Testar no PC"),
		idSyncLocal:   u.button(idSyncLocal, 462, 399, 114, 35, "Sincronizar"),
	}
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
		visible := ed.open && (id != idURLLocal || u.choice().Kind == "website")
		u.show(h, visible)
		if visible {
			u.enable(h, (id != idSyncLocal || !u.busy) && (id != idDeleteLocal || ed.saved >= 0))
		}
	}
}
func (u *deckUI) drawEditor(hdc uintptr) {
	title, content, subtle := rgb(184, 248, 154), rgb(23, 31, 29), rgb(176, 197, 183)
	u.panel(hdc, 29, 172, 207, 228, 12, content, rgb(49, 63, 56))
	u.write(hdc, 31, 181, 195, 24, "MEUS ATALHOS NESTE PC", u.small, title)
	u.write(hdc, 255, 181, 315, 24, "EDITAR AÇÃO", u.small, title)
	u.write(hdc, 255, 242, 313, 23, "PROGRAMA INSTALADO OU OUTRA AÇÃO", u.small, subtle)
	if u.choice().Kind == "website" {
		u.write(hdc, 255, 292, 313, 23, "ENDEREÇO DO SITE (HTTPS)", u.small, subtle)
	} else {
		u.write(hdc, 255, 301, 313, 40, "Escolha na lista ou localize um .exe instalado neste PC.", u.font, subtle)
	}
	u.write(hdc, 255, 339, 313, 23, "EDITAR ÍCONE  ·  LINK HTTPS", u.small, subtle)
}
