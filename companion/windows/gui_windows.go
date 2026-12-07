package main

import (
	"context"
	"crypto/sha256"
	"errors"
	"fmt"
	"net/url"
	"os"
	"runtime"
	"strconv"
	"strings"
	"syscall"
	"time"
	"unsafe"

	qrcode "github.com/skip2/go-qrcode"
)

const (
	wmPaint               = 0x000f
	wmDestroy             = 0x0002
	wmTimer               = 0x0113
	wmCommand             = 0x0111
	wmSetFont             = 0x0030
	idNew                 = 101
	idAgain               = 102
	idManual              = 103
	idWeb                 = 104
	idKeys                = 105
	idUnstart             = 107
	idPause               = 108
	idHelp                = 109
	idOverview            = 111
	companionClientWidth  = 744
	companionClientHeight = 572
	swShow                = 5
	swHide                = 0
)

type winClass struct {
	Size, Style                        uint32
	Proc                               uintptr
	ClassExtra, WindowExtra            int32
	Instance, Icon, Cursor, Background uintptr
	MenuName, Name                     *uint16
	SmallIcon                          uintptr
}
type winPoint struct{ X, Y int32 }
type winRect struct{ Left, Top, Right, Bottom int32 }
type winMsg struct {
	Hwnd           uintptr
	Message        uint32
	WParam, LParam uintptr
	Time           uint32
	Point          winPoint
	Private        uint32
}
type paintStruct struct {
	HDC                uintptr
	Erase              int32
	Paint              winRect
	Restore, IncUpdate int32
	Reserved           [32]byte
}

var (
	gdi             = syscall.NewLazyDLL("gdi32.dll")
	companionWindow uintptr
	ui              *deckUI
)

type operResult struct {
	apps       map[string]programChoice
	generation uint64
	kind       string
	api        apiResponse
	cfg        config
	code       int
	err        error
	elapsed    time.Duration
}
type deckUI struct {
	buttonFont, inputBrush               uintptr
	sawCustomButton, smokeOK             bool
	apps                                 map[string]programChoice
	inventoryNext                        time.Time
	inventoryGeneration                  uint64
	tray                                 *companionTray
	editor                               editorState
	catalogDirty                         bool
	catalogNext                          time.Time
	h, instance, edit, statusText        uintptr
	controls                             map[int]uintptr
	font, heading, small, mono           uintptr
	scale                                int
	a                                    api
	path                                 string
	cfg                                  config
	bitmap                               [][]bool
	ref                                  string
	expiry, timeNext                     time.Time
	status                               string
	busy, healthy, paused, online, smoke bool
	result                               chan operResult
	misses                               int
}

func pstr(s string) *uint16       { return syscall.StringToUTF16Ptr(strings.ReplaceAll(s, "\x00", "")) }
func ptr(v *uint16) uintptr       { return uintptr(unsafe.Pointer(v)) }
func rgb(r, g, b uintptr) uintptr { return r | (g << 8) | (b << 16) }
func (u *deckUI) px(n int) int32  { return int32(n * u.scale / 96) }
func (u *deckUI) modify(s string) {
	u.status = s
	if u.statusText != 0 {
		setText(u.statusText, s)
	}
	user.NewProc("InvalidateRect").Call(u.h, 0, 0)
}
func (u *deckUI) button(id, x, y, w, h int, label string) uintptr {
	return u.create("BUTTON", label, 0x4001000B, id, x, y, w, h)
}
func (u *deckUI) create(class, title string, style uintptr, id, x, y, w, h int) uintptr {
	c, n := pstr(class), pstr(title)
	child, _, _ := user.NewProc("CreateWindowExW").Call(0, ptr(c), ptr(n), style, uintptr(u.px(x)), uintptr(u.px(y)), uintptr(u.px(w)), uintptr(u.px(h)), u.h, uintptr(id), u.instance, 0)
	runtime.KeepAlive(c)
	runtime.KeepAlive(n)
	if child != 0 {
		user.NewProc("SendMessageW").Call(child, wmSetFont, u.font, 1)
	}
	return child
}
func setText(h uintptr, label string) {
	s := pstr(label)
	user.NewProc("SetWindowTextW").Call(h, ptr(s))
	runtime.KeepAlive(s)
}
func (u *deckUI) show(h uintptr, on bool) {
	v := uintptr(swHide)
	if on {
		v = swShow
	}
	user.NewProc("ShowWindow").Call(h, v)
}
func (u *deckUI) enable(h uintptr, on bool) {
	v := uintptr(0)
	if on {
		v = 1
	}
	user.NewProc("EnableWindow").Call(h, v)
}
func (u *deckUI) fontAt(size, weight int) uintptr {
	face := pstr("Segoe UI")
	f, _, _ := gdi.NewProc("CreateFontW").Call(uintptr(-u.px(size)), 0, 0, 0, uintptr(weight), 0, 0, 0, 1, 0, 0, 5, 0, ptr(face))
	runtime.KeepAlive(face)
	return f
}
func (u *deckUI) configure() {
	u.font, u.heading, u.small, u.mono = u.fontAt(15, 500), u.fontAt(36, 700), u.fontAt(12, 650), u.fontAt(23, 700)
	u.buttonFont = u.fontAt(14, 600)
	u.inputBrush, _, _ = gdi.NewProc("CreateSolidBrush").Call(deckSurface)
	u.controls = make(map[int]uintptr)
	// Creating controls in reading order also makes keyboard tab order stable.
	add := func(id, x, y, w, h int, label string) { u.controls[id] = u.button(id, x, y, w, h, label) }
	add(idOverview, 17, 117, 157, 42, "Conexão")
	add(idEditor, 17, 166, 157, 42, "Meus atalhos")
	add(idHelp, 17, 399, 157, 36, "Abrir Nolvya")
	add(idInstall, 17, 445, 157, 53, "Instalar e iniciar com o Windows")
	add(idUnstart, 17, 506, 157, 35, "Desativar início")
	add(idNew, 447, 307, 121, 38, "Gerar QR")
	add(idAgain, 576, 307, 132, 38, "Verificar servidor")
	u.edit = u.create("EDIT", "", 0x40810080, 110, 447, 398, 116, 34)
	add(idManual, 571, 395, 137, 38, "Vincular com código")
	add(idWeb, 231, 310, 231, 41, "Sites HTTPS: desligados")
	add(idKeys, 472, 310, 231, 41, "Atalhos: desligados")
	add(idPause, 231, 361, 472, 39, "Pausar conexão")
	add(idInventory, 231, 410, 472, 39, "Compartilhar apps do Windows")
	u.statusText = u.create("STATIC", u.status, 0x50000000, 112, 229, 511, 469, 38)
	user.NewProc("SendMessageW").Call(u.edit, 0x00C5, 32, 0)
	hint := pstr("Código")
	user.NewProc("SendMessageW").Call(u.edit, 0x1501, 1, ptr(hint))
	runtime.KeepAlive(hint)
	u.editorControls()
	u.adjust()
}
func (u *deckUI) adjust() {
	for id, h := range u.controls {
		link := id == idAgain || id == idNew || id == idManual
		nav := id == idOverview || id == idEditor || id == idHelp || id == idInstall || id == idUnstart
		visible := nav || (link != u.cfg.Paired && !u.editor.open)
		u.show(h, visible)
		u.enable(h, (!u.busy || !link) && (!link || u.healthy || id == idAgain) && (id != idEditor || u.cfg.Paired))
	}
	u.show(u.edit, !u.cfg.Paired && !u.editor.open)
	u.adjustEditor()
	if u.cfg.ShareInventory {
		setText(u.controls[idInventory], "Apps compartilhados  ·  Desativar")
	} else {
		setText(u.controls[idInventory], "Compartilhar apps do Windows")
	}
	if u.tray != nil {
		u.tray.refreshStatus()
	}
	u.enable(u.edit, !u.busy && u.healthy)
	if u.cfg.Web {
		setText(u.controls[idWeb], "Sites HTTPS: ligados")
	} else {
		setText(u.controls[idWeb], "Sites HTTPS: desligados")
	}
	if u.cfg.Keys {
		setText(u.controls[idKeys], "Atalhos: ligados")
	} else {
		setText(u.controls[idKeys], "Atalhos: desligados")
	}
	if u.paused {
		setText(u.controls[idPause], "Retomar conexão")
	} else {
		setText(u.controls[idPause], "Pausar conexão")
	}
	if len(u.bitmap) > 0 {
		setText(u.controls[idNew], "Gerar novo QR")
	} else {
		setText(u.controls[idNew], "Gerar QR")
	}
	for _, id := range []int{idOverview, idEditor} {
		user.NewProc("InvalidateRect").Call(u.controls[id], 0, 0)
	}
	user.NewProc("InvalidateRect").Call(u.h, 0, 0)
}
func (u *deckUI) fill(hdc uintptr, x, y, w, h int, color uintptr) {
	rect := winRect{u.px(x), u.px(y), u.px(x + w), u.px(y + h)}
	brush, _, _ := gdi.NewProc("CreateSolidBrush").Call(color)
	user.NewProc("FillRect").Call(hdc, uintptr(unsafe.Pointer(&rect)), brush)
	gdi.NewProc("DeleteObject").Call(brush)
}
func (u *deckUI) write(hdc uintptr, x, y, w, h int, value string, font, col uintptr) {
	rect := winRect{u.px(x), u.px(y), u.px(x + w), u.px(y + h)}
	old, _, _ := gdi.NewProc("SelectObject").Call(hdc, font)
	gdi.NewProc("SetBkMode").Call(hdc, 1)
	gdi.NewProc("SetTextColor").Call(hdc, col)
	s := pstr(value)
	user.NewProc("DrawTextW").Call(hdc, ptr(s), ^uintptr(0), uintptr(unsafe.Pointer(&rect)), 0x10|0x0800)
	runtime.KeepAlive(s)
	gdi.NewProc("SelectObject").Call(hdc, old)
}
func (u *deckUI) draw() {
	var ps paintStruct
	hdc, _, _ := user.NewProc("BeginPaint").Call(u.h, uintptr(unsafe.Pointer(&ps)))
	defer user.NewProc("EndPaint").Call(u.h, uintptr(unsafe.Pointer(&ps)))
	u.fill(hdc, 0, 0, companionClientWidth, companionClientHeight, deckCanvas)
	u.fill(hdc, 0, 0, 191, companionClientHeight, deckRail)
	u.fill(hdc, 190, 0, 1, companionClientHeight, deckBorder)
	u.panel(hdc, 17, 23, 37, 37, 11, deckAccent, deckAccent)
	for i := 0; i < 2; i++ {
		for j := 0; j < 2; j++ {
			u.fill(hdc, 25+i*11, 31+j*11, 7, 7, deckRail)
		}
	}
	u.write(hdc, 65, 23, 116, 17, "NOLVYA ONE", u.small, deckText)
	u.write(hdc, 65, 41, 116, 19, "COMPANION", u.small, deckQuiet)
	u.write(hdc, 19, 85, 145, 22, "ESTE COMPUTADOR", u.small, deckQuiet)
	u.fill(hdc, 17, 372, 157, 1, deckBorder)
	u.write(hdc, 19, 380, 151, 17, "APLICATIVO", u.small, deckQuiet)
	u.write(hdc, 19, 548, 146, 18, "WINDOWS  /  BETA", u.small, deckQuiet)

	kicker, title, description := "CONTROLE REMOTO", "Central do PC", "Gerencie o vínculo e escolha o que o Nolvya pode controlar neste PC."
	if u.editor.open {
		kicker, title, description = "CONTROLE REMOTO  /  BIBLIOTECA", "Meus atalhos", "Crie ações neste PC e adicione-as aos botões do seu Stream Deck."
	}
	u.write(hdc, 214, 25, 506, 20, kicker, u.small, deckAccent)
	u.write(hdc, 213, 50, 508, 50, title, u.heading, deckText)
	u.write(hdc, 215, 103, 503, 27, description, u.font, deckQuiet)
	u.fill(hdc, 214, 133, 506, 1, deckBorder)

	switch {
	case u.editor.open:
		u.drawEditor(hdc)
	case !u.cfg.Paired:
		u.drawPairing(hdc)
	default:
		u.drawConnection(hdc)
	}

	u.panel(hdc, 214, 479, 506, 80, 14, deckSurface, deckBorder)
	u.write(hdc, 229, 488, 468, 17, "STATUS DO COMPANION", u.small, deckAccent)
}
func (u *deckUI) drawPairing(hdc uintptr) {
	u.panel(hdc, 214, 148, 214, 307, 18, deckSurface, deckBorder)
	u.panel(hdc, 434, 148, 286, 307, 18, deckSurface, deckBorder)
	u.write(hdc, 230, 166, 182, 21, "01   QR DO COMPUTADOR", u.small, deckAccent)
	if len(u.bitmap) > 0 {
		const side, x, y = 182, 230, 196
		u.fill(hdc, x, y, side, side, rgb(255, 255, 255))
		n := len(u.bitmap)
		scale := (side - 8) / n
		off := (side - scale*n) / 2
		brush, _, _ := gdi.NewProc("GetStockObject").Call(4)
		for i, row := range u.bitmap {
			for j := 0; j < n; {
				if !row[j] {
					j++
					continue
				}
				start := j
				for j < n && row[j] {
					j++
				}
				X, Y := x+off+start*scale, y+off+i*scale
				r := winRect{u.px(X), u.px(Y), u.px(X + (j-start)*scale), u.px(Y + scale)}
				user.NewProc("FillRect").Call(hdc, uintptr(unsafe.Pointer(&r)), brush)
			}
		}
		sec := max(0, int(time.Until(u.expiry).Seconds())+1)
		u.write(hdc, 231, 390, 180, 22, fmt.Sprintf("QR expira em %d:%02d", sec/60, sec%60), u.small, deckQuiet)
	} else {
		u.write(hdc, 230, 216, 180, 76, "Assim que o servidor estiver disponível, o QR aparecerá aqui.", u.font, deckQuiet)
	}
	u.write(hdc, 447, 167, 258, 22, "02   VINCULE PELO CELULAR", u.small, deckAccent)
	u.write(hdc, 447, 199, 258, 55, "Escaneie, entre no Nolvya se necessário e confira a referência abaixo.", u.font, deckQuiet)
	u.write(hdc, 447, 252, 257, 17, "REFERÊNCIA DESTE PC", u.small, deckQuiet)
	ref := u.ref
	if ref == "" {
		ref = "Ainda não gerada"
	}
	u.write(hdc, 447, 273, 257, 28, ref, u.mono, deckText)
	u.write(hdc, 447, 365, 260, 23, "OU VINCULE COM O CÓDIGO DO NOLVYA", u.small, deckQuiet)
}
func (u *deckUI) drawConnection(hdc uintptr) {
	u.panel(hdc, 214, 148, 506, 114, 18, deckSurface, deckBorder)
	tag, color := "RECONECTANDO", deckQuiet
	if u.paused {
		tag, color = "CONEXÃO PAUSADA", deckWarning
	} else if u.online {
		tag, color = "PC ONLINE", deckAccent
	}
	u.panel(hdc, 231, 166, 9, 9, 6, color, color)
	u.write(hdc, 248, 161, 447, 20, tag, u.small, color)
	u.write(hdc, 230, 189, 469, 29, pcName(), u.mono, deckText)
	note := "No Nolvya: Ferramentas  ›  Stream Deck"
	if companionInstalled() {
		note = "Instalado neste perfil  ·  Disponível no menu Iniciar"
	}
	u.write(hdc, 231, 226, 472, 23, note, u.font, deckQuiet)
	u.panel(hdc, 214, 273, 506, 189, 18, deckSurface, deckBorder)
	u.write(hdc, 231, 284, 472, 21, "CONTROLES E PERMISSÕES DESTE PC", u.small, deckQuiet)
}
func (u *deckUI) launchOp(kind string, f func() operResult) {
	if u.busy {
		return
	}
	u.busy = true
	u.adjust()
	go func() { r := f(); r.kind = kind; u.result <- r }()
}
func (u *deckUI) health() {
	u.modify("Verificando se o pareamento está disponível no Nolvya…")
	u.launchOp("health", func() operResult {
		r, c, e := u.a.call(context.Background(), "", map[string]string{"op": "health"})
		return operResult{api: r, code: c, err: e}
	})
}
func (u *deckUI) newQR() {
	cfg := u.cfg
	var err error
	cfg.Token, err = newToken()
	if err != nil {
		u.modify(err.Error())
		return
	}
	cfg.QRPending, cfg.Paired, cfg.Pending = true, false, ""
	fingerprint := fmt.Sprintf("%x", sha256.Sum256([]byte(cfg.Token)))
	expiry := time.Now().Add(5 * time.Minute)
	params := url.Values{"deckCompanion": {fingerprint}, "pc": {pcName()}, "expires": {strconv.FormatInt(expiry.Unix(), 10)}}
	qr, err := qrcode.New("https://nolvyaone.com.br/deck-pair.php#"+params.Encode(), qrcode.Medium)
	if err != nil {
		u.modify("Não foi possível gerar o QR. Tente o código manual.")
		return
	}
	if err = save(u.path, cfg); err != nil {
		u.modify("Não foi possível salvar a configuração neste PC.")
		return
	}
	u.cfg, u.bitmap, u.ref, u.expiry = cfg, qr.Bitmap(), strings.ToUpper(fingerprint[:8]), expiry
	u.timeNext = time.Now().Add(2 * time.Second)
	u.misses = 0
	u.modify("Aguardando aprovação no celular. O Windows detecta o vínculo automaticamente.")
	u.adjust()
}
func (u *deckUI) manual() {
	var buf [48]uint16
	user.NewProc("GetWindowTextW").Call(u.edit, uintptr(unsafe.Pointer(&buf[0])), uintptr(len(buf)))
	code := strings.ToLower(strings.ReplaceAll(strings.TrimSpace(syscall.UTF16ToString(buf[:])), "-", ""))
	if !pairingCode.MatchString(code) {
		u.modify("Cole o código gerado em Conexão com o PC, no Stream Deck.")
		return
	}
	cfg := u.cfg
	token, err := newToken()
	if err != nil {
		u.modify(err.Error())
		return
	}
	cfg.Token, cfg.Pending, cfg.Paired, cfg.QRPending = token, code, false, false
	if err = save(u.path, cfg); err != nil {
		u.modify("Não foi possível salvar a configuração neste PC.")
		return
	}
	u.cfg, u.bitmap, u.ref = cfg, nil, ""
	u.modify("Validando código no Nolvya…")
	u.launchOp("redeem", func() operResult { c, e := redeem(u.a, u.path, cfg); return operResult{cfg: c, err: e} })
}
func (u *deckUI) resultReady(r operResult) {
	u.busy = false
	switch r.kind {
	case "health":
		u.healthy = r.err == nil && r.api.Ready
		if u.healthy {
			u.modify("Servidor pronto. Gere um QR ou use seu código manual.")
			if !u.cfg.QRPending && u.cfg.Pending == "" {
				u.newQR()
			}
		} else {
			if r.code == 404 || r.code == 503 {
				u.modify("Pareamento não disponível no site. Verifique se a API e a migração foram publicadas.")
			} else {
				u.modify("Não consegui confirmar o servidor Nolvya. Confira a internet e tente de novo.")
			}
		}
	case "probe":
		if r.err == nil {
			u.paired(r.cfg)
		} else if r.code != 404 {
			u.modify("Não consegui verificar o vínculo. Tentando novamente…")
		} else {
			if !u.expiry.IsZero() {
				u.modify("Aguardando aprovação no celular. O Windows detecta o vínculo automaticamente.")
			} else {
				u.newQR()
			}
		}
	case "redeem":
		u.cfg = r.cfg
		if r.err != nil {
			u.modify(r.err.Error())
		} else {
			u.paired(r.cfg)
		}
	case "poll":
		if u.paused {
			break
		}
		if r.code == 401 {
			_ = autorun(false)
			if err := os.Remove(u.path); err != nil && !os.IsNotExist(err) {
				u.modify("PC desvinculado. Não consegui limpar a configuração local.")
				u.paused = true
				break
			}
			u.cfg = config{}
			u.editor.open = false
			u.catalogDirty = false
			u.online, u.healthy, u.paused = false, false, false
			u.apps = nil
			u.inventoryGeneration++
			u.modify("Este PC foi desvinculado. Use Verificar servidor para parear novamente.")
		} else if r.err != nil {
			u.online = false
			u.misses = min(u.misses+1, 4)
			u.timeNext = time.Now().Add(time.Duration(u.misses) * 3 * time.Second)
			u.modify("Sem conexão com o Nolvya. Reconectando automaticamente…")
		} else {
			u.misses = 0
			if !u.online {
				u.modify("Conectado. Você pode usar os botões do Deck no celular.")
			}
			u.online = true
			if c := r.api.Command; c != nil && hexID.MatchString(c.ID) {
				outcome := ""
				if c.Kind == "winapp" {
					outcome = dispatchInventory(u.cfg.ShareInventory, u.apps, *c, r.elapsed+500*time.Millisecond, launchInventory)
				} else if c.Kind == "native" {
					outcome = dispatchLocal(u.cfg, *c, r.elapsed+500*time.Millisecond, launchLocal)
				} else {
					outcome = dispatch(u.cfg, *c, r.elapsed+500*time.Millisecond, launch)
				}
				label := map[string]string{"done": "Ação aceita pelo Windows.", "declined": "Ação não permitida neste PC.", "failed": "O Windows não conseguiu executar a ação."}
				u.modify(label[outcome])
				token := u.cfg.Token
				u.launchOp("ack", func() operResult {
					_, _, err := u.a.call(context.Background(), token, map[string]string{"op": "ack", "id": c.ID, "result": outcome})
					return operResult{err: err}
				})
			}
		}
	case "inventory":
		u.inventoryResult(r)
	case "catalog":
		if r.err != nil || !r.api.OK {
			u.catalogDirty = true
			if r.code == 422 || r.code == 503 {
				u.modify("Atalhos salvos neste PC. O catálogo do site precisa da atualização e da migração.")
			}
			if r.code != 422 && r.code != 503 && r.code != 401 {
				u.modify("Atalhos salvos neste PC. Vou sincronizar quando a conexão voltar.")
			}
		} else if u.editor.open || len(u.cfg.Shortcuts) > 0 {
			u.modify("Atalhos sincronizados. No Deck, abra Atalhos do PC para adicionar um botão.")
		}
	case "ack":
		if r.err != nil {
			u.modify("A ação pode ter ocorrido, mas o Nolvya não recebeu a confirmação.")
		}
	}
	u.adjust()
}
func (u *deckUI) paired(cfg config) {
	u.cfg, u.bitmap, u.ref = cfg, nil, ""
	u.catalogDirty = true
	u.catalogNext = time.Time{}
	u.timeNext = time.Time{}
	u.modify("Computador vinculado. Conectando ao Stream Deck…")
}
func (u *deckUI) tick() {
	if u.smoke {
		u.smokeOK = u.sawCustomButton
		user.NewProc("DestroyWindow").Call(u.h)
		return
	}
	select {
	case r := <-u.result:
		u.resultReady(r)
	default:
	}
	now := time.Now()
	if len(u.bitmap) > 0 {
		if now.After(u.expiry) {
			u.bitmap = nil
			u.ref = ""
			u.modify("QR expirado. Clique em Gerar QR para tentar de novo.")
		}
		user.NewProc("InvalidateRect").Call(u.h, 0, 0)
	}
	if u.busy || u.paused || now.Before(u.timeNext) {
		return
	}
	u.timeNext = now.Add(2200 * time.Millisecond)
	cfg := u.cfg
	if cfg.Paired {
		if (cfg.ShareInventory || cfg.ClearInventory) && !now.Before(u.inventoryNext) && u.online {
			u.syncInventory()
			return
		}
		if u.catalogDirty && !now.Before(u.catalogNext) && u.online {
			u.syncCatalog()
			return
		}
		u.launchOp("poll", func() operResult {
			start := time.Now()
			r, c, e := u.a.call(context.Background(), cfg.Token, map[string]string{"op": "poll"})
			return operResult{api: r, code: c, err: e, elapsed: time.Since(start)}
		})
	} else if u.healthy && cfg.QRPending && (u.expiry.IsZero() || now.Before(u.expiry)) {
		u.launchOp("probe", func() operResult { z, c, e := verifyQR(u.a, u.path, cfg); return operResult{cfg: z, code: c, err: e} })
	}
}
func (u *deckUI) click(id int) {
	if u.busy && (id == idNew || id == idAgain || id == idManual) {
		return
	}
	switch id {
	case idInventory:
		u.toggleInventory()
	case idOverview:
		if u.editor.open {
			u.showEditor()
		}
	case idEditor:
		if u.cfg.Paired && !u.editor.open {
			u.showEditor()
		}
	case idInstall:
		if askWindows(u.h, "Instalar e iniciar com o Windows", "Instalar o Companion neste perfil, criar um atalho no menu Iniciar e abrir automaticamente quando você entrar no Windows? O vínculo atual será mantido.") {
			result := installAndStartDesktop(installCompanionForUser, enableInstalledDesktopStartup)
			u.modify(result.message())
			showDesktopSetupProblem(u.h, result)
		}
	case idNewLocal, idDeleteLocal, idPickLocal, idTestLocal, idSaveLocal, idSyncLocal:
		if u.editor.open && u.cfg.Paired {
			u.editorClick(id)
		}
	case idNew:
		if u.healthy {
			u.newQR()
		}
	case idAgain:
		u.health()
	case idManual:
		if u.healthy {
			u.manual()
		}
	case idPause:
		u.paused = !u.paused
		if u.paused {
			u.online = false
			u.modify("Conexão pausada neste PC.")
		} else {
			u.timeNext = time.Time{}
			u.modify("Retomando conexão…")
		}
	case idWeb, idKeys:
		cfg := u.cfg
		if id == idWeb {
			cfg.Web = !cfg.Web
		} else {
			cfg.Keys = !cfg.Keys
		}
		if err := save(u.path, cfg); err != nil {
			u.modify("Não consegui salvar esta configuração.")
		} else {
			u.cfg = cfg
			u.modify("Preferência salva neste PC.")
		}
	case idUnstart:
		if err := autorun(false); err != nil {
			u.modify("O Windows não aceitou desativar o início automático: " + err.Error())
		} else {
			u.modify("Início automático desativado. O Companion continua instalado.")
		}
	case idHelp:
		_ = openShell("https://nolvyaone.com.br/pulse.php", "")
	}
	u.adjust()
}
func wndProc(h, m, w, l uintptr) uintptr {
	if ui != nil && ui.h == h {
		if ui.tray != nil && ui.tray.handle(m, w, l) {
			return 0
		}
		switch m {
		case 0x002b:
			if ui.drawButton(l) {
				return 1
			}
		case 0x0133, 0x0134, 0x0138:
			if ui.inputBrush != 0 {
				return ui.controlsColor(w)
			}
		case wmPaint:
			ui.draw()
			return 0
		case wmTimer:
			ui.tick()
			return 0
		case wmCommand:
			id, notification := int(w&0xffff), (w>>16)&0xffff
			if ui.editor.open && notification == 1 {
				if id == idLocalList {
					sel := localMessage(ui.editor.controls[idLocalList], 0x0188, 0, 0)
					ui.refreshEditor(sel)
				}
				if id == idTargetList {
					c := ui.choice()
					if queryText(ui.editor.controls[idNameLocal]) == "" {
						setText(ui.editor.controls[idNameLocal], c.Name)
					}
					ui.adjust()
					user.NewProc("InvalidateRect").Call(ui.h, 0, 0)
				}
			}
			if notification == 0 {
				ui.click(id)
			}
			return 0
		case wmDestroy:
			if ui.tray != nil {
				ui.tray.remove()
			}
			user.NewProc("KillTimer").Call(h, 1)
			user.NewProc("PostQuitMessage").Call(0)
			return 0
		}
	}
	r, _, _ := user.NewProc("DefWindowProcW").Call(h, uintptr(m), w, l)
	return r
}
func main() {
	runtime.LockOSThread()
	smoke := len(os.Args) > 1 && os.Args[1] == "--ui-smoke"
	startup := len(os.Args) > 1 && os.Args[1] == "--startup"
	if err := windowMain(smoke, startup); err != nil {
		if !smoke {
			msg, title := pstr(err.Error()), pstr("Nolvya Deck Companion")
			user.NewProc("MessageBoxW").Call(0, ptr(msg), ptr(title), 0x10)
			runtime.KeepAlive(msg)
			runtime.KeepAlive(title)
		}
		os.Exit(1)
	}
}
func windowMain(smoke, startup bool) error {
	name := pstr(`Local\NolvyaDeckCompanion-v1`)
	if smoke {
		name = pstr(`Local\NolvyaDeckCompanion-smoke`)
	}
	mutex, _, merr := kernel.NewProc("CreateMutexW").Call(0, 0, ptr(name))
	runtime.KeepAlive(name)
	if mutex == 0 {
		return merr
	}
	defer kernel.NewProc("CloseHandle").Call(mutex)
	if merr == syscall.Errno(183) {
		if !smoke && showRunningCompanion() {
			return nil
		}
		return errors.New("O Companion já está aberto.")
	}
	user.NewProc("SetProcessDPIAware").Call()
	scale := 96
	proc := user.NewProc("GetDpiForSystem")
	if proc.Find() == nil {
		v, _, _ := proc.Call()
		if v >= 96 && v <= 288 {
			scale = int(v)
		}
	}
	var work winRect
	if ok, _, _ := user.NewProc("SystemParametersInfoW").Call(0x0030, 0, uintptr(unsafe.Pointer(&work)), 0); ok != 0 {
		scale = fitDesktopScale(scale, int(work.Right-work.Left), int(work.Bottom-work.Top))
	}
	instance, _, _ := kernel.NewProc("GetModuleHandleW").Call(0)
	cursor, _, _ := user.NewProc("LoadCursorW").Call(0, 32512)
	cl := winClass{Proc: syscall.NewCallback(wndProc), Instance: instance, Cursor: cursor, Name: pstr("NolvyaDeckCompanionUI")}
	cl.Size = uint32(unsafe.Sizeof(cl))
	if r, _, e := user.NewProc("RegisterClassExW").Call(uintptr(unsafe.Pointer(&cl))); r == 0 {
		return e
	}
	ui = &deckUI{instance: instance, a: newAPI(), scale: scale, status: "Servidor ainda não verificado.", result: make(chan operResult, 1), smoke: smoke}
	if !smoke {
		var err error
		ui.path, err = configPath()
		if err != nil {
			return err
		}
		ui.cfg, err = readConfig(ui.path)
		if err != nil && !os.IsNotExist(err) {
			return fmt.Errorf("Não consegui ler o vínculo local: %w", err)
		}
	}
	if smoke {
		ui.cfg.Paired = true
	}
	style := uintptr(0x02CA0000) // caption, system menu, minimize, clip child controls, no resize
	rect := winRect{0, 0, ui.px(companionClientWidth), ui.px(companionClientHeight)}
	user.NewProc("AdjustWindowRect").Call(uintptr(unsafe.Pointer(&rect)), style, 0)
	title := pstr("Nolvya Deck Companion")
	h, _, err := user.NewProc("CreateWindowExW").Call(0, ptr(cl.Name), ptr(title), style,
		0x80000000, 0x80000000, uintptr(rect.Right-rect.Left), uintptr(rect.Bottom-rect.Top), 0, 0, instance, 0)
	runtime.KeepAlive(cl.Name)
	runtime.KeepAlive(title)
	if h == 0 {
		return err
	}
	ui.h = h
	companionWindow = h
	setDarkCaption(h)
	if !smoke {
		ui.tray = newCompanionTray(h, ui)
	}
	ui.catalogDirty = ui.cfg.Paired
	ui.configure()
	if smoke {
		ui.editor.choices = []programChoice{{"Bloco de Notas", "program", "builtin:editor"}}
		ui.showEditor()
	}
	for _, v := range ui.controls {
		if v == 0 {
			return errors.New("Não foi possível abrir todos os controles do Companion.")
		}
	}
	for _, v := range ui.editor.controls {
		if v == 0 {
			return errors.New("Não foi possível abrir o editor de atalhos.")
		}
	}
	if ui.statusText == 0 || ui.edit == 0 {
		return errors.New("Não foi possível abrir o campo de código.")
	}
	how := uintptr(swShow)
	if startup {
		how = 2
	}
	user.NewProc("ShowWindow").Call(h, how)
	if startup && ui.tray != nil && ui.tray.ready {
		ui.tray.hide()
	}
	user.NewProc("UpdateWindow").Call(h)
	if timer, _, e := user.NewProc("SetTimer").Call(h, 1, 500, 0); timer == 0 {
		return e
	}
	if !smoke && !ui.cfg.Paired {
		if ui.cfg.Pending != "" {
			cfg := ui.cfg
			ui.launchOp("redeem", func() operResult { c, e := redeem(ui.a, ui.path, cfg); return operResult{cfg: c, err: e} })
		} else {
			ui.health()
		}
	}
	defer func() {
		for _, f := range []uintptr{ui.font, ui.heading, ui.small, ui.mono, ui.buttonFont, ui.inputBrush} {
			if f != 0 {
				gdi.NewProc("DeleteObject").Call(f)
			}
		}
	}()
	var msg winMsg
	for {
		pos := uintptr(unsafe.Pointer(&msg))
		result, _, last := user.NewProc("GetMessageW").Call(pos, 0, 0, 0)
		if int32(result) == -1 {
			return last
		}
		if result == 0 {
			if smoke && !ui.smokeOK {
				return errors.New("Os controles personalizados não foram renderizados.")
			}
			return nil
		}
		if handled, _, _ := user.NewProc("IsDialogMessageW").Call(h, pos); handled == 0 {
			user.NewProc("TranslateMessage").Call(pos)
			user.NewProc("DispatchMessageW").Call(pos)
		}
	}
}
