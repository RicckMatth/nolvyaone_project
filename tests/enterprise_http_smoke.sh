#!/usr/bin/env bash
set -euo pipefail
[[ "${DB_DATABASE:-}" == nolvya_test && "${DB_HOST:-}" == 127.0.0.1 ]] || { echo 'Use somente o banco descartável do CI.'; exit 1; }
# Apenas o servidor PHP descartável do CI recebe o perfil TI Admin da conta fixture.
export NOLVYA_TI_ADMIN_EMAIL_SHA256="$(printf '%s' 'owner@example.test' | sha256sum | cut -d' ' -f1)"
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
python3 - "$tmp/state.json" <<'PY'
import json,sys
state=json.load(open(sys.argv[1]))
assert state['actor']['role']=='ti_admin', 'HTTP fixture did not authenticate as TI Admin'
assert state['tickets'], 'Expected a TI Admin-visible ticket'
PY
read -r ticket version < <(python3 -c 'import json,sys;s=json.load(open(sys.argv[1]));print(s["tickets"][0]["id"],s["version"])' "$tmp/state.json")
printf '%s' 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j9U0AAAAASUVORK5CYII=' | base64 -d > "$tmp/print.png"
curl -fsS -b "$tmp/cookies" -H "X-CSRF-Token: $csrf" -F "print=@$tmp/print.png" -F "ticketId=$ticket" -F "version=$version" "$base/api/enterprise-file.php?workspaceId=ws-team" -o "$tmp/upload.json"
file=$(python3 -c 'import json,sys;s=json.load(open(sys.argv[1]));print(s["tickets"][0]["attachments"][-1]["id"])' "$tmp/upload.json")
download="$base/api/enterprise-file.php?workspaceId=ws-team&id=$file"
test "$(curl -sS -o /dev/null -w '%{http_code}' "$download")" = 401
curl -fsS -b "$tmp/cookies" "$download" -o "$tmp/download.png"
cmp "$tmp/print.png" "$tmp/download.png"
echo 'Login real, CSRF, anexo privado e download HTTP verificados.'
post_schedule() {
  curl -fsS -b "$tmp/cookies" -H "X-CSRF-Token: $csrf" -H 'Content-Type: application/json' --data-binary "@$1" "$api" -o "$2"
}
python3 - "$tmp/upload.json" > "$tmp/module.json" <<'PY'
import json,sys
state=json.load(open(sys.argv[1]))
print(json.dumps({"action":"saveModule","version":state["version"],"module":{
    "name":"Escalas de teste","icon":"E","status":"published","template":"schedules",
    "permissions":{"view":["user","it","manager"],"edit":["manager"]},"notifyOnUpdate":False}}))
PY
post_schedule "$tmp/module.json" "$tmp/module-result.json"
python3 - "$tmp/module-result.json" > "$tmp/draft.json" <<'PY'
import json,sys
state=json.load(open(sys.argv[1]))
module=next(m for m in state["modules"] if m["template"]=="schedules")
print(json.dumps({"action":"generateSchedule","version":state["version"],"moduleId":module["id"],
    "employees":["owner@example.test"],"from":"2026-11-09","to":"2026-11-15","pattern":"12x36",
    "start":"19:00","minutes":480,"breaks":[{"kind":"meal","offset":240}]}))
PY
post_schedule "$tmp/draft.json" "$tmp/draft-result.json"
python3 - "$tmp/draft-result.json" > "$tmp/publish.json" <<'PY'
import json,sys
state=json.load(open(sys.argv[1]))
assert len(state["shifts"])==7 and all(s["status"]=="draft" for s in state["shifts"])
print(json.dumps({"action":"publishSchedule","version":state["version"],"moduleId":state["shifts"][0]["moduleId"]}))
PY
post_schedule "$tmp/publish.json" "$tmp/publish-result.json"
python3 - "$tmp/publish-result.json" <<'PY'
import json,sys
state=json.load(open(sys.argv[1]))
assert all(s["status"]=="published" for s in state["shifts"])
assert sum(s["kind"]=="work" for s in state["shifts"])==4
assert state["shifts"][0]["end"]-state["shifts"][0]["start"]==12*3600000
assert any(n["title"]=="Sua escala foi atualizada" for n in state["notifications"])
PY
echo 'Geração e publicação de escala 12x36 com aviso verificadas via HTTP.'
