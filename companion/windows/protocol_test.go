package main

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func TestAllowedActions(t *testing.T) {
	cfg := config{Web: true, Keys: true}
	for _, tc := range []struct {
		kind, target string
		ok           bool
	}{
		{"app", "discord", true}, {"app", "editor", true}, {"app", "calculator", true}, {"key", "Ctrl+C", true}, {"key", "VolumeMute", true},
		{"web", "https://www.google.com/search?q=foo%20bar", true}, {"web", "https://example.com", true},
		{"app", "cmd", false}, {"app", "powershell", false}, {"app", "discord --other", false}, {"key", "Win+R", false}, {"key", "Enter", false}, {"key", "Ctrl+V", false},
		{"web", "http://example.com", false}, {"web", "file:///C:/Windows", false}, {"web", "https://localhost", false}, {"web", "https://127.0.0.1", false},
		{"web", "https://example.local", false}, {"web", "https://evil.com:3333", false}, {"web", "https://usr@evil.com", false}, {"web", "https://evil.com\\tmp", false},
	} {
		if got := allowed(cfg, command{Kind: tc.kind, Target: tc.target}); got != tc.ok {
			t.Errorf("%s %s => %t", tc.kind, tc.target, got)
		}
	}
	if allowed(config{}, command{Kind: "web", Target: "https://example.com"}) || allowed(config{}, command{Kind: "key", Target: "Ctrl+C"}) {
		t.Fatal("categorias de risco desativadas por padrão")
	}
}

func TestDispatchChecksExpiryAndReportsOutcome(t *testing.T) {
	cmd := command{ID: strings.Repeat("a", 32), Kind: "app", Target: "discord", TTL: 3}
	calls := 0
	execute := func(c command) error {
		calls++
		if c.Target != "discord" {
			t.Fatal("unexpected target")
		}
		return nil
	}
	if dispatch(config{}, cmd, 3*time.Second, execute) != "failed" || calls != 0 {
		t.Fatal("expired command executed")
	}
	if dispatch(config{}, cmd, time.Second, execute) != "done" || calls != 1 {
		t.Fatal("allowed command failed")
	}
	cmd.Target = "powershell"
	if dispatch(config{}, cmd, 0, execute) != "declined" || calls != 1 {
		t.Fatal("unapproved command executed")
	}
	cmd.Target = "discord"
	cmd.ID = "bad"
	if dispatch(config{}, cmd, 0, execute) != "failed" || calls != 1 {
		t.Fatal("invalid command executed")
	}
}

func TestProtocolAndRedirect(t *testing.T) {
	token := strings.Repeat("a", 64)
	target := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { t.Error("redirect followed") }))
	defer target.Close()
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != "POST" || r.Header.Get("X-Nolvya-Device") != token || r.Header.Get("Content-Type") != "application/json" {
			t.Error("invalid device authentication")
		}
		raw, _ := io.ReadAll(r.Body)
		var body map[string]string
		_ = json.Unmarshal(raw, &body)
		if body["op"] == "probe" {
			http.Redirect(w, r, target.URL, http.StatusTemporaryRedirect)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"command":{"id":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","kind":"app","target":"discord","ttl":10}}`))
	}))
	defer upstream.Close()
	a := newAPI()
	a.url = upstream.URL
	got, code, err := a.call(context.Background(), token, map[string]string{"op": "poll"})
	if err != nil || code != 200 || got.Command == nil || got.Command.Target != "discord" {
		t.Fatalf("poll: %v %d %v", got, code, err)
	}
	if _, code, err := a.call(context.Background(), token, map[string]string{"op": "probe"}); code != 307 || err == nil {
		t.Fatalf("redirect: %d %v", code, err)
	}
}
