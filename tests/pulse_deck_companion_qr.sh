#!/usr/bin/env bash
set -euo pipefail
root="$(mktemp -d)"
PORT=18273
base="http://127.0.0.1:$PORT"
user="deck-qr-${RANDOM}-${RANDOM}@example.com"
password='Companion CI only! v0.2'
export QR_TEST_USER="$user" QR_TEST_PASSWORD="$password"
cleanup(){
  if [[ -n "${PHP_PID:-}" ]]; then kill "$PHP_PID" 2>/dev/null || true; fi
  rm -rf "$root"
  php -r 'require "app/Bootstrap.php"; db()->prepare("DELETE FROM users WHERE email=?")->execute([getenv("QR_TEST_USER")]);' >/dev/null 2>&1 || true
}
trap cleanup EXIT
php -r 'require "app/Auth.php"; registerUser("Deck QR CI",getenv("QR_TEST_USER"),getenv("QR_TEST_PASSWORD"));'
php -S "127.0.0.1:$PORT" -t public > "$root/php.log" 2>&1 &
PHP_PID=$!
for i in $(seq 1 40); do
  if curl -fsS "$base/deck-pair.php" -c "$root/cookies" -o "$root/start" 2>/dev/null; then break; fi
  sleep .15
done
grep -q 'Conectar computador' "$root/start"
csrf=$(sed -n 's/.*window.NolvyaPair={"csrf":"\([0-9a-f]*\)".*/\1/p' "$root/start")
[[ -n "$csrf" ]]
expiry=$(( $(date +%s) + 250 ))
fingerprint=$(openssl rand -hex 32)
curl -fsS "$base/deck-pair.php" -c "$root/cookies" -b "$root/cookies" \
  --data-urlencode "csrf=$csrf" --data-urlencode "fingerprint=$fingerprint" \
  --data-urlencode 'name=PC de teste' --data-urlencode "expiry=$expiry" | grep -q '/login.php'
curl -sS -o /dev/null -D "$root/login-head" "$base/login.php" -b "$root/cookies" -c "$root/cookies" \
  --data-urlencode "csrf=$csrf" --data-urlencode "email=$user" --data-urlencode "password=$password"
grep -qi '^Location: /deck-pair.php' "$root/login-head"
curl -fsS "$base/deck-pair.php" -b "$root/cookies" -c "$root/cookies" -o "$root/after"
grep -q "$fingerprint" "$root/after"
grep -q '"authenticated":true' "$root/after"
csrf=$(sed -n 's/.*window.NolvyaPair={"csrf":"\([0-9a-f]*\)".*/\1/p' "$root/after")
curl -fsS "$base/api/deck-companion.php" -b "$root/cookies" -c "$root/cookies" \
  -H 'Content-Type: application/json' -H "X-CSRF-Token: $csrf" \
  --data "{\"op\":\"approve\",\"fingerprint\":\"$fingerprint\",\"name\":\"PC de teste\",\"expiry\":$expiry}" | grep -q '"id"'
curl -fsS "$base/deck-pair.php" -b "$root/cookies" -c "$root/cookies" | grep -q '"pending":null'
echo 'Pareamento QR retoma após login real e limpa a solicitação após vincular.'
