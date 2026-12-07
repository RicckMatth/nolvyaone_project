package main

import (
	"context"
	"os"
	"path/filepath"
	"strings"
	"time"
)

const idInventory = 261

func (u *deckUI) toggleInventory() {
	if !u.cfg.Paired {
		return
	}
	cfg := u.cfg
	enabling := !cfg.ShareInventory
	if enabling && !askWindows(u.h, "Compartilhar apps deste PC", "Enviar os nomes dos programas detectados apenas à sua conta Nolvya e permitir abri-los pelo Deck? Caminhos, argumentos e arquivos não saem deste PC.") {
		return
	}
	cfg.ShareInventory = enabling
	// Persist an outstanding clear so disabling is still propagated after an offline restart.
	cfg.ClearInventory = !enabling
	if err := save(u.path, cfg); err != nil {
		u.modify("Não consegui salvar a permissão de compartilhamento.")
		return
	}
	u.cfg = cfg
	u.inventoryGeneration++
	u.apps = nil
	u.inventoryNext = time.Time{}
	if enabling {
		u.modify("Compartilhamento ativado. Preparando a lista da sua conta.")
	} else {
		u.modify("Compartilhamento desativado. Bloqueio aplicado neste PC.")
	}
	u.adjust()
}
func (u *deckUI) syncInventory() {
	if u.busy || !u.cfg.Paired {
		return
	}
	cfg := u.cfg
	gen := u.inventoryGeneration
	u.inventoryNext = time.Now().Add(time.Minute)
	u.launchOp("inventory", func() operResult {
		var choices []programChoice
		if cfg.ShareInventory {
			listed := localProgramChoices()
			for _, v := range listed {
				if !strings.HasPrefix(v.Value, "builtin:") {
					choices = append(choices, v)
				}
			}
			// Discord's Start Menu link commonly points to its updater with fixed arguments.
			// Publish only our pre-approved built-in action and only when that updater exists.
			found := false
			for _, v := range choices {
				if strings.EqualFold(v.Name, "Discord") {
					found = true
					break
				}
			}
			if !found {
				updater := filepath.Join(os.Getenv("LOCALAPPDATA"), "Discord", "Update.exe")
				if filepath.IsAbs(updater) {
					if st, e := os.Stat(updater); e == nil && st.Mode().IsRegular() {
						choices = append([]programChoice{{"Discord", "program", "builtin:discord"}}, choices...)
					}
				}
			}
		}
		entries, lookup := publishedInventory(cfg.Token, choices)
		r, c, e := u.a.call(context.Background(), cfg.Token, map[string]any{"op": "inventory_sync", "entries": entries})
		return operResult{api: r, code: c, err: e, apps: lookup, generation: gen}
	})
}
func (u *deckUI) inventoryResult(r operResult) {
	if r.generation != u.inventoryGeneration {
		return
	}
	if r.err != nil || !r.api.OK {
		if r.code == 503 || r.code == 422 {
			u.modify("A lista de apps precisa da nova versão e migração do site.")
		}
		return
	}
	if u.cfg.ShareInventory {
		u.apps = r.apps
		u.inventoryNext = time.Now().Add(15 * time.Minute)
		u.modify("Lista de apps atualizada. No site, abra Stream Deck → Apps do Windows.")
	} else {
		cfg := u.cfg
		cfg.ClearInventory = false
		if save(u.path, cfg) == nil {
			u.cfg = cfg
		}
		u.apps = nil
		u.modify("Compartilhamento desativado e lista removida da conta.")
	}
}
func launchInventory(v programChoice) error {
	return launchLocal(localShortcut{Kind: "program", Value: v.Value})
}
