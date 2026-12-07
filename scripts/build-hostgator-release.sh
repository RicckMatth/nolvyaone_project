#!/usr/bin/env bash
set -euo pipefail
umask 022
cd "$(dirname "$0")/.."

sha="${1:?informe o SHA aprovado}"
out="${2:?informe o diretorio absoluto de destino}"
[[ "$sha" =~ ^[a-f0-9]{40}$ && "$out" == /* ]]
test "$(git rev-parse HEAD)" = "$sha"
test ! -e .env
test -s public/tools/scan/ocr-v1/tesseract.min.js
test -s public/tools/scan/ocr-v1/por.traineddata.gz
test ! -e "$out"
bash scripts/build-deck-beta-download.sh
mkdir -p -- "$out"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT

tar --sort=name --format=gnu --mtime='@0' --owner=0 --group=0 --numeric-owner \
  --exclude='*.log' --exclude='*.sql.gz' --exclude='*.bak' \
  -cf "$tmp/release.tar" app public resources database scripts .env.example
tar -tf "$tmp/release.tar" > "$tmp/files.txt"
if grep -Eq '(^|/)\.env$|(^|/)(\.git|node_modules|vendor)/|(^|/).+\.(pem|p12|pfx|key)$' "$tmp/files.txt"; then
  echo 'Possivel arquivo privado no pacote.' >&2
  exit 1
fi
grep -Fxq 'public/.htaccess' "$tmp/files.txt"
gzip -n -c "$tmp/release.tar" > "$out/nolvya-release.tar.gz"
(cd "$out" && sha256sum nolvya-release.tar.gz > SHA256SUMS.txt)
printf '%s\n' "$sha" > "$out/COMMIT.txt"
