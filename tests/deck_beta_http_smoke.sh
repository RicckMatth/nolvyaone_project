#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
tmp="$(mktemp -d)"
server=
trap 'if [[ -n "$server" ]]; then kill "$server" 2>/dev/null || true; fi; rm -rf -- "$tmp"' EXIT
mkdir -p "$tmp/public" "$tmp/app/deck-beta"
cp public/deck-beta.php "$tmp/public/"
cp app/Auth.php app/State.php app/Bootstrap.php app/DeckTrial.php "$tmp/app/"
invite='0123456789abcdef0123456789abcdef0123456789abcdef'
digest="$(printf '%s' "$invite" | sha256sum | cut -d ' ' -f 1)"
sed -E "s/(DECK_BETA_INVITE_HASH = ')[a-f0-9]{64}/\1${digest}/; s/(DECK_BETA_INVITE_EXPIRES = )[0-9]+/\1$(( $(date +%s) + 600 ))/" app/deck-beta/settings.php > "$tmp/app/deck-beta/settings.php"
version="$(sed -n "s/^const DECK_BETA_VERSION = '\([^']*\)';$/\1/p" app/deck-beta/settings.php)"
for arch in x64 arm64; do
  { printf 'MZ-fixture-%s\n' "$arch"; head -c 1024 /dev/zero; } > "$tmp/app/deck-beta/Nolvya-Deck-Companion-$version-beta-$arch.exe"
done
port=18289
php -S "127.0.0.1:$port" -t "$tmp/public" > "$tmp/server.log" 2>&1 &
server=$!
base="http://127.0.0.1:$port"
for i in {1..30}; do
  if curl -fsS "$base/deck-beta.php" -o "$tmp/landing.html" 2>/dev/null; then break; fi
  sleep .1
done
grep -Fq 'Baixar .exe x64' "$tmp/landing.html"
code="$(curl -sS -o "$tmp/without" -w '%{http_code}' --data 'architecture=x64' "$base/deck-beta.php")"
[[ "$code" == 403 ]]
code="$(curl -sS -o "$tmp/invalid" -w '%{http_code}' --data "invite=$invite&architecture=../../bad" "$base/deck-beta.php")"
[[ "$code" == 400 ]]
code="$(curl -sS -o "$tmp/forbidden" -w '%{http_code}' "$base/app/deck-beta/Nolvya-Deck-Companion-$version-beta-x64.exe")"
[[ "$code" == 404 ]]
for arch in x64 arm64; do
  filename="Nolvya-Deck-Companion-$version-beta-$arch.exe"
  curl -fsS -D "$tmp/headers" -o "$tmp/received" --data "architecture=$arch&invite=$invite" "$base/deck-beta.php"
  grep -Fqi "Content-Disposition: attachment; filename=\"$filename\"" "$tmp/headers"
  grep -Fqi 'Cache-Control: no-store' "$tmp/headers"
  cmp "$tmp/received" "$tmp/app/deck-beta/$filename"
done
curl -fsS -D "$tmp/url-headers" -o "$tmp/url-received" --data-urlencode "invite=$base/deck-beta.php?convite=$invite" --data "architecture=x64" "$base/deck-beta.php"
grep -Fqi 'Content-Disposition: attachment' "$tmp/url-headers"
cmp "$tmp/url-received" "$tmp/app/deck-beta/Nolvya-Deck-Companion-$version-beta-x64.exe"
echo 'Convite bloqueia acesso sem autorização e entrega as duas arquiteturas diretamente como EXE.'
