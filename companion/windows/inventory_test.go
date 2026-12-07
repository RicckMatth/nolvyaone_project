package main

import (
	"encoding/json"
	"strings"
	"testing"
	"time"
)

func TestInventoryRedactsPathsAndIsBoundToDevice(t *testing.T) {
	pen := programChoice{"Paint", "program", `C:\Program Files\Some Vendor\Paint.exe`}
	media := programChoice{"Pause", "media", "MediaPlayPause"}
	builtin := programChoice{"Bloco de Notas", "program", "builtin:editor"}
	first, map1 := publishedInventory("key-1", []programChoice{pen, media, builtin, pen})
	other, _ := publishedInventory("key-2", []programChoice{pen})
	if len(first) != 1 || len(other) != 1 || len(map1) != 1 || first[0].ID == other[0].ID {
		t.Fatal("inventory not filtered, deduped and bound to device")
	}
	raw, _ := json.Marshal(first)
	if strings.Contains(string(raw), "Program Files") || strings.Contains(string(raw), "Paint.exe") || strings.Contains(string(raw), "builtin") {
		t.Fatalf("local inventory detail leaked: %s", raw)
	}
	if !strings.Contains(string(raw), "Paint") {
		t.Fatal("missing program name")
	}
}
func TestInventoryDispatchRejectsDisabledExpiredAndUnknown(t *testing.T) {
	app := programChoice{"Paint", "program", `C:\Apps\paint.exe`}
	data, cache := publishedInventory("account-device-key", []programChoice{app})
	cmd := command{Kind: "winapp", ID: strings.Repeat("f", 32), Target: data[0].ID, TTL: 3}
	calls := 0
	run := func(v programChoice) error {
		if v != app {
			t.Fatal("not the locally selected app")
		}
		calls++
		return nil
	}
	if dispatchInventory(false, cache, cmd, 0, run) != "declined" || dispatchInventory(true, cache, cmd, 3*time.Second, run) != "failed" || dispatchInventory(true, nil, cmd, 0, run) != "declined" || calls != 0 {
		t.Fatal("invalid command accepted")
	}
	if dispatchInventory(true, cache, cmd, time.Second, run) != "done" || calls != 1 {
		t.Fatal("approved command did not launch")
	}
}
