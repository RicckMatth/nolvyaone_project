#!/usr/bin/env bash
set -euo pipefail
[[ "${DB_DATABASE:-}" == nolvya_test && "${DB_HOST:-}" == 127.0.0.1 ]] || { echo 'Use somente o banco descartável do CI.'; exit 1; }
tmp=$(mktemp -d)
php -r 'require "app/Auth.php"; $q=db()->prepare("UPDATE users SET password_hash=? WHERE email=?"); $q->execute([password_hash("nolvya-fixture-2026",PASSWORD_DEFAULT),"owner@example.test"]);'
php -d session.save_path="$tmp" -S 127.0.0.1:8094 -t public > "$tmp/server.log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; rm -rf "$tmp"' EXIT
base=http://127.0.0.1:8094
api="$base/api/enterprise.php?workspaceId=ws-team"
for attempt in {1..20}; do
  if curl -fsS "$base/login.php" -c "$tmp/cookies" -o "$tmp/login.html" 2>/dev/null; then break; fi
  sleep 0.25
done
csrf=$(python3 -c 'import re,sys;print(re.search(r"name=\"csrf\" value=\"([a-f0-9]+)\"",open(sys.argv[1]).read())[1])' "$tmp/login.html")
test "$(curl -sS -o /dev/null -w '%{http_code}' "$api")" = 401
test "$(curl -sS -o /dev/null -w '%{http_code}' -b "$tmp/cookies" -c "$tmp/cookies" --data-urlencode "csrf=$csrf" --data-urlencode 'email=owner@example.test' --data-urlencode 'password=nolvya-fixture-2026' "$base/login.php")" = 303
curl -fsS -b "$tmp/cookies" "$base/" -o "$tmp/index.html"
csrf=$(python3 -c 'import re,sys;print(re.search(r"\"csrf\":\"([a-f0-9]+)\"",open(sys.argv[1]).read())[1])' "$tmp/index.html")
test "$(curl -sS -o /dev/null -w '%{http_code}' -b "$tmp/cookies" -H 'Content-Type: application/json' -d '{}' "$api")" = 403
curl -fsS -b "$tmp/cookies" "$api" -o "$tmp/state.json"
read -r ticket version < <(python3 -c 'import json,sys;s=json.load(open(sys.argv[1]));print(s["tickets"][0]["id"],s["version"])' "$tmp/state.json")
printf '%s' 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j9U0AAAAASUVORK5CYII=' | base64 -d > "$tmp/print.png"
curl -fsS -b "$tmp/cookies" -H "X-CSRF-Token: $csrf" -F "print=@$tmp/print.png" -F "ticketId=$ticket" -F "version=$version" "$base/api/enterprise-file.php?workspaceId=ws-team" -o "$tmp/upload.json"
file=$(python3 -c 'import json,sys;s=json.load(open(sys.argv[1]));print(s["tickets"][0]["attachments"][-1]["id"])' "$tmp/upload.json")
download="$base/api/enterprise-file.php?workspaceId=ws-team&id=$file"
test "$(curl -sS -o /dev/null -w '%{http_code}' "$download")" = 401
curl -fsS -b "$tmp/cookies" "$download" -o "$tmp/download.png"
cmp "$tmp/print.png" "$tmp/download.png"
echo 'Login real, CSRF, anexo privado e download HTTP verificados.'
