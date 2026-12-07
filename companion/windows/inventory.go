package main

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"strings"
	"time"
	"unicode"
)

const maxInventory = 400

type programChoice struct{ Name, Kind, Value string }

func inventoryID(token, value string) string {
	mac := hmac.New(sha256.New, []byte(token))
	_, _ = mac.Write([]byte("nolvya-deck-app-v1\x00" + strings.ToLower(value)))
	return hex.EncodeToString(mac.Sum(nil)[:16])
}
func publishedInventory(token string, choices []programChoice) ([]shortcutMetadata, map[string]programChoice) {
	payload := make([]shortcutMetadata, 0, min(len(choices), maxInventory))
	lookup := make(map[string]programChoice)
	for _, app := range choices {
		if app.Kind != "program" || app.Value == "" || (strings.HasPrefix(app.Value, "builtin:") && app.Value != "builtin:discord") {
			continue
		}
		name := strings.TrimSpace(strings.Map(func(r rune) rune {
			if r == '/' || r == '\\' {
				return ' '
			}
			if unicode.IsControl(r) {
				return -1
			}
			return r
		}, app.Name))
		runes := []rune(name)
		if len(runes) > 40 {
			name = string(runes[:40])
			name = strings.TrimSpace(name)
		}
		if name == "" {
			continue
		}
		id := inventoryID(token, app.Value)
		if _, seen := lookup[id]; seen {
			continue
		}
		lookup[id] = app
		payload = append(payload, shortcutMetadata{ID: id, Name: name, Kind: "program"})
		if len(payload) == maxInventory {
			break
		}
	}
	return payload, lookup
}
func dispatchInventory(enabled bool, apps map[string]programChoice, c command, age time.Duration, run func(programChoice) error) string {
	if !hexID.MatchString(c.ID) || !hexID.MatchString(c.Target) || c.TTL <= 0 || c.TTL > 12 || age >= time.Duration(c.TTL)*time.Second {
		return "failed"
	}
	v, found := apps[c.Target]
	if !enabled || !found || v.Kind != "program" {
		return "declined"
	}
	if err := run(v); err != nil {
		return "failed"
	}
	return "done"
}
