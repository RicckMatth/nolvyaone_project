#!/usr/bin/env bash
set -euo pipefail
umask 022
cd "$(dirname "$0")/.."

test -f app/deck-beta/.htaccess
[[ "$(go env GOVERSION)" == go1.25.11 ]]
version="$(sed -n "s/^const DECK_BETA_VERSION = '\([^']*\)';$/\1/p" app/deck-beta/settings.php)"
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
out="$PWD/app/deck-beta"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
(
  cd companion/windows
  export GOTOOLCHAIN=local GOWORK=off CGO_ENABLED=0
  go mod verify
  for variant in amd64:x64 arm64:arm64; do
    arch="${variant%%:*}"
    label="${variant#*:}"
    GOOS=windows GOARCH="$arch" go build -mod=readonly -trimpath -buildvcs=false \
      -ldflags='-H=windowsgui -s -w -buildid=' -o "$tmp/$label.exe" .
  done
)
python3 - "$tmp" <<'PY'
from pathlib import Path
import struct
import sys

p = Path(sys.argv[1])
for label, machine in [('x64', 0x8664), ('arm64', 0xaa64)]:
    raw = (p / (label + '.exe')).read_bytes()
    assert raw[:2] == b'MZ' and len(raw) < 16_000_000
    header = struct.unpack_from('<I', raw, 0x3c)[0]
    assert raw[header:header+4] == b'PE\0\0'
    assert struct.unpack_from('<H', raw, header + 4)[0] == machine
PY
for label in x64 arm64; do
  install -m 0644 "$tmp/$label.exe" "$out/Nolvya-Deck-Companion-$version-beta-$label.exe"
done
printf 'Beta do Companion preparado no diretório privado do deploy.\n'
