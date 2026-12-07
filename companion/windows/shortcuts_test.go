package main

import (
	"encoding/json"
	"strings"
	"testing"
	"time"
)

func TestCatalogueNeverExposesTarget(t *testing.T) {
	entry := localShortcut{ID: strings.Repeat("a", 32), Name: "Meu editor", Kind: "program", Value: `C:\Apps\editor.exe`, Icon: "https://example.org/icon.png"}
	payload, err := json.Marshal(shortcutCatalog([]localShortcut{entry}))
	if err != nil || strings.Contains(string(payload), "editor.exe") || strings.Contains(string(payload), "value") {
		t.Fatalf("private target leaked: %s (%v)", payload, err)
	}
	if !strings.Contains(string(payload), "https://example.org/icon.png") {
		t.Fatal("icon not published")
	}
}
func TestNativeCommandMatchesOnlySavedLocalShortcut(t *testing.T) {
	entry := localShortcut{ID: strings.Repeat("a", 32), Name: "Meu editor", Kind: "program", Value: "builtin:editor"}
	cfg := config{Shortcuts: []localShortcut{entry}}
	cmd := command{ID: strings.Repeat("b", 32), Kind: "native", Target: entry.ID, TTL: 3}
	count := 0
	launch := func(v localShortcut) error {
		count++
		if v.Value != "builtin:editor" {
			t.Fatal("target did not come from local config")
		}
		return nil
	}
	if dispatchLocal(cfg, cmd, time.Second, launch) != "done" || count != 1 {
		t.Fatal("approved command failed")
	}
	cmd.Target = strings.Repeat("c", 32)
	if dispatchLocal(cfg, cmd, time.Second, launch) != "declined" || count != 1 {
		t.Fatal("unknown shortcut was accepted")
	}
	cmd.Target = entry.ID
	if dispatchLocal(cfg, cmd, 3*time.Second, launch) != "failed" || count != 1 {
		t.Fatal("expired shortcut was accepted")
	}
	cfg.Shortcuts[0].Kind, cfg.Shortcuts[0].Value = "media", "VolumeMute"
	if dispatchLocal(cfg, cmd, time.Second, launch) != "declined" || count != 1 {
		t.Fatal("disabled local action was accepted")
	}
}
