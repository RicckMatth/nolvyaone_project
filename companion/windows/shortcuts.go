package main

import (
	"errors"
	"strings"
	"time"
	"unicode"
)

const maxShortcuts = 24

// Only metadata output by catalog() leaves the computer.
type localShortcut struct {
	ID    string `json:"id"`
	Name  string `json:"name"`
	Kind  string `json:"kind"`
	Value string `json:"value"`
	Icon  string `json:"icon,omitempty"`
}
type shortcutMetadata struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	Kind string `json:"kind"`
	Icon string `json:"icon,omitempty"`
}

func shortcutCatalog(entries []localShortcut) []shortcutMetadata {
	list := make([]shortcutMetadata, 0, len(entries))
	for _, v := range entries {
		list = append(list, shortcutMetadata{v.ID, v.Name, v.Kind, v.Icon})
	}
	return list
}
func validShortcut(v localShortcut) error {
	if !hexID.MatchString(v.ID) || v.Name == "" || len(v.Name) > 160 || strings.TrimSpace(v.Name) != v.Name || strings.ContainsFunc(v.Name, unicode.IsControl) {
		return errors.New("Use um nome de até 40 caracteres para o atalho.")
	}
	if v.Icon != "" && !safeWeb(v.Icon) {
		return errors.New("Use um link HTTPS público para o ícone.")
	}
	switch v.Kind {
	case "program":
		if v.Value == "" || strings.ContainsAny(v.Value, "\x00\r\n") || len(v.Value) > 1024 {
			return errors.New("Escolha um programa da lista ou um executável local.")
		}
	case "website":
		if !safeWeb(v.Value) {
			return errors.New("Use um endereço HTTPS público.")
		}
	case "media":
		switch v.Value {
		case "MediaPlayPause", "VolumeUp", "VolumeDown", "VolumeMute":
			return nil
		}
		return errors.New("Ação de mídia inválida.")
	default:
		return errors.New("Tipo de atalho inválido.")
	}
	return nil
}
func dispatchLocal(cfg config, cmd command, age time.Duration, run func(localShortcut) error) string {
	if !hexID.MatchString(cmd.ID) || !hexID.MatchString(cmd.Target) || cmd.TTL <= 0 || cmd.TTL > 12 || age >= time.Duration(cmd.TTL)*time.Second {
		return "failed"
	}
	for _, entry := range cfg.Shortcuts {
		if entry.ID != cmd.Target {
			continue
		}
		if err := validShortcut(entry); err != nil {
			return "declined"
		}
		if (entry.Kind == "website" && !cfg.Web) || (entry.Kind == "media" && !cfg.Keys) {
			return "declined"
		}
		if err := run(entry); err != nil {
			return "failed"
		}
		return "done"
	}
	return "declined"
}
