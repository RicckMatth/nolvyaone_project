package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"time"
)

const endpoint = "https://nolvyaone.com.br/api/deck-companion.php"

var (
	hexID       = regexp.MustCompile("^[a-f0-9]{32}$")
	hexToken    = regexp.MustCompile("^[a-f0-9]{64}$")
	domain      = regexp.MustCompile(`^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z](?:[a-z0-9-]*[a-z0-9])?$`)
	pairingCode = regexp.MustCompile("^[a-f0-9]{24}$")
)

type command struct {
	ID     string `json:"id"`
	Kind   string `json:"kind"`
	Target string `json:"target"`
	TTL    int    `json:"ttl"`
}

type config struct {
	ShareInventory bool            `json:",omitempty"`
	ClearInventory bool            `json:",omitempty"`
	Shortcuts      []localShortcut `json:",omitempty"`
	QRPending      bool            `json:",omitempty"`
	Token          string
	Pending        string `json:",omitempty"`
	Paired         bool
	Web            bool
	Keys           bool
}

type apiResponse struct {
	OK      bool     `json:"ok"`
	Ready   bool     `json:"ready"`
	Device  string   `json:"device"`
	Command *command `json:"command"`
	Message string   `json:"message"`
}

type api struct {
	url    string
	client *http.Client
}

func newAPI() api {
	return api{endpoint, &http.Client{Timeout: 6 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error {
		return http.ErrUseLastResponse
	}}}
}

func (a api) call(ctx context.Context, token string, params any) (apiResponse, int, error) {
	var result apiResponse
	if token != "" && !hexToken.MatchString(token) {
		return result, 0, errors.New("credencial inválida")
	}
	raw, err := json.Marshal(params)
	if err != nil {
		return result, 0, err
	}
	if len(raw) > 131072 {
		return result, 0, errors.New("Lista grande demais para sincronizar.")
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, a.url, bytes.NewReader(raw))
	if err != nil {
		return result, 0, err
	}
	req.Header.Set("Content-Type", "application/json")
	if token != "" {
		req.Header.Set("X-Nolvya-Device", token)
	}
	req.Header.Set("User-Agent", "NolvyaDeckCompanion/0.1")
	res, err := a.client.Do(req)
	if err != nil {
		return result, 0, errors.New("sem conexão com o servidor Nolvya")
	}
	defer res.Body.Close()
	data, err := io.ReadAll(io.LimitReader(res.Body, 4097))
	if err != nil || len(data) > 4096 || json.Unmarshal(data, &result) != nil {
		return result, res.StatusCode, errors.New("resposta inesperada do servidor Nolvya")
	}
	if res.StatusCode != http.StatusOK {
		if result.Message == "" {
			return result, res.StatusCode, fmt.Errorf("servidor respondeu %d", res.StatusCode)
		}
		return result, res.StatusCode, errors.New(result.Message)
	}
	return result, res.StatusCode, nil
}

func safeWeb(target string) bool {
	if len(target) > 500 || strings.ContainsAny(target, "\\ \t\n\r\x00") {
		return false
	}
	u, err := url.Parse(target)
	if err != nil || !strings.HasPrefix(target, "https://") || u.User != nil || u.Host != u.Hostname() || !domain.MatchString(strings.ToLower(u.Host)) {
		return false
	}
	for _, suffix := range []string{".local", ".localhost", ".internal", ".test", ".invalid", ".onion", ".lan"} {
		if strings.HasSuffix(strings.ToLower(u.Host), suffix) {
			return false
		}
	}
	return true
}

func allowed(cfg config, c command) bool {
	switch c.Kind {
	case "app":
		return c.Target == "discord" || c.Target == "editor" || c.Target == "calculator"
	case "web":
		return cfg.Web && safeWeb(c.Target)
	case "key":
		if !cfg.Keys {
			return false
		}
		switch c.Target {
		case "Ctrl+C", "MediaPlayPause", "VolumeUp", "VolumeDown", "VolumeMute":
			return true
		}
	}
	return false
}

func dispatch(cfg config, c command, elapsed time.Duration, launch func(command) error) string {
	if !hexID.MatchString(c.ID) || c.TTL <= 0 || c.TTL > 12 || elapsed >= time.Duration(c.TTL)*time.Second {
		return "failed"
	}
	if !allowed(cfg, c) {
		return "declined"
	}
	if err := launch(c); err != nil {
		return "failed"
	}
	return "done"
}
