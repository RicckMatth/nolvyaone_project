package main

import (
	"bytes"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
	"unsafe"
)

func TestWindowsDPAPIRoundTrip(t *testing.T) {
	original := []byte("configuration round trip")
	enc, err := dpapi(original, false)
	if err != nil || bytes.Contains(enc, original) {
		t.Fatalf("DPAPI protect: %v", err)
	}
	dec, err := dpapi(enc, true)
	if err != nil || !bytes.Equal(dec, original) {
		t.Fatalf("DPAPI unprotect: %v", err)
	}
}

func TestConfigPersistsAcrossProcessRuns(t *testing.T) {
	file := filepath.Join(t.TempDir(), "test.dat")
	cfg := config{Token: strings.Repeat("a", 64), QRPending: true}
	if err := save(file, cfg); err != nil {
		t.Fatal(err)
	}
	cfg.QRPending, cfg.Paired = false, true
	if err := save(file, cfg); err != nil {
		t.Fatal(err)
	}
	restored, err := readConfig(file)
	if err != nil || !reflect.DeepEqual(restored, cfg) {
		t.Fatalf("restore: %v", err)
	}
}

func TestWindowsInputSize(t *testing.T) {
	if unsafe.Sizeof(input{}) != 40 {
		t.Fatal("expected the Win64 INPUT struct to be 40 bytes")
	}
}
