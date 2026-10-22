#!/usr/bin/env bash
set -euo pipefail
[[ "${NOLVYA_TEST_DB:-}" == 'nolvya_ci_test' && "${APP_ENV:-}" == 'testing' ]] || exit 1
pid=''
folder="$(mktemp -d)"
cleanup() { if [[ -n "$pid" ]]; then kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true; fi; }
trap 'cleanup; rm -rf "$folder"' EXIT
start() {
 cleanup
 AUTH_TEST_BYPASS="$1" AUTH_TEST_USER_ID="${2:-1}" php -S 127.0.0.1:18088 -t public > "$folder/server.log" 2>&1 &
 pid=$!
 for _ in {1..30}; do if curl -s -o /dev/null http://127.0.0.1:18088/api/spreadsheets.php; then return; fi; sleep .2; done
 cat "$folder/server.log"; exit 1
}
status() {
 local expected="$1"; shift
 local actual
 actual="$(curl -s -o "$folder/response" -w '%{http_code}' "$@")"
 if [[ "$actual" != "$expected" ]]; then cat "$folder/response"; echo "Expected $expected, got $actual"; exit 1; fi
}
base='http://127.0.0.1:18088'
start false
status 401 "$base/api/spreadsheets.php"
start true 2
status 200 "$base/api/spreadsheets.php"
status 403 -X POST -H 'Content-Type: application/json' -d '{"action":"create"}' "$base/api/spreadsheets.php"
start true 1
status 405 -X DELETE "$base/api/spreadsheets.php"
status 419 -X POST -H 'Content-Type: application/json' -d '{"action":"create"}' "$base/api/spreadsheets.php"
curl -s -c "$folder/cookies" "$base/" > "$folder/app.html"
csrf="$(python3 - "$folder/app.html" <<'PY'
import json,re,sys
html=open(sys.argv[1]).read()
print(json.loads(re.search(r'window\.__NOLVYA_BOOTSTRAP__=(.*?);</script>',html).group(1))['csrf'])
PY
)"
status 201 -b "$folder/cookies" -X POST -H 'Content-Type: application/json' -H "X-CSRF-TOKEN: $csrf" -d '{"action":"create","book":{"schemaVersion":1,"name":"HTTP test","favorite":false,"projects":[],"sheets":[{"id":"s1","name":"Dados","rows":10,"cols":5,"cells":{"A1":"20"}}]}}' "$base/api/spreadsheets.php"
id="$(python3 - "$folder/response" <<'PY'
import json,sys
print(json.load(open(sys.argv[1]))['id'])
PY
)"
status 200 -b "$folder/cookies" "$base/api/spreadsheets.php?id=$id"
status 409 -b "$folder/cookies" -X POST -H 'Content-Type: application/json' -H "X-CSRF-TOKEN: $csrf" -d "{\"action\":\"delete\",\"id\":\"$id\",\"version\":0}" "$base/api/spreadsheets.php"
status 200 -b "$folder/cookies" -X POST -H 'Content-Type: application/json' -H "X-CSRF-TOKEN: $csrf" -d "{\"action\":\"delete\",\"id\":\"$id\",\"version\":1}" "$base/api/spreadsheets.php"
echo 'Spreadsheet HTTP: auth, viewer, CSRF, create/read, conflict, soft delete: PASS'
