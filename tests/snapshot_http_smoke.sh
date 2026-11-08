#!/usr/bin/env bash
set -euo pipefail
: "${NOLVYA_TEST_DB:?}"
[[ "$NOLVYA_TEST_DB" == "nolvya_ci_test" && "${APP_ENV:-}" == "testing" ]] || { echo "Refusing non-test environment"; exit 1; }
pid=""
cleanup() { if [[ -n "$pid" ]]; then kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true; fi; }
trap cleanup EXIT
start_server() {
  cleanup
  pid=""
  AUTH_TEST_BYPASS="$1" AUTH_TEST_USER_ID="${2:-1}" php -S 127.0.0.1:18087 -t public > /tmp/nolvya-http-ci.log 2>&1 &
  pid=$!
  for _ in {1..30}; do
    if curl --silent --output /dev/null http://127.0.0.1:18087/api/snapshot-restore.php; then return; fi
    sleep 0.2
  done
  cat /tmp/nolvya-http-ci.log
  exit 1
}
expect_status() {
  local expected="$1"; shift
  local actual
  actual="$(curl --silent --output /tmp/nolvya-http-response.json --write-out '%{http_code}' "$@")"
  if [[ "$actual" != "$expected" ]]; then
    echo "Expected HTTP $expected, got $actual"
    cat /tmp/nolvya-http-response.json
    exit 1
  fi
}
start_server false 1
expect_status 200 http://127.0.0.1:18087/
grep -q 'Tudo que importa' /tmp/nolvya-http-response.json
grep -q 'href="/login.php"' /tmp/nolvya-http-response.json
! grep -q 'Continuar com Google' /tmp/nolvya-http-response.json
expect_status 302 -D /tmp/nolvya-http-headers.txt http://127.0.0.1:18087/auth/google.php
grep -qi 'Location: /login.php?google=unavailable' /tmp/nolvya-http-headers.txt
expect_status 200 http://127.0.0.1:18087/login.php
expect_status 401 http://127.0.0.1:18087/api/snapshot-restore.php
expect_status 401 http://127.0.0.1:18087/api/membership.php
start_server true 2
expect_status 403 http://127.0.0.1:18087/api/snapshot-restore.php
expect_status 403 -X POST -H 'Content-Type: application/json' -d '{"snapshotId":1,"version":3,"confirmation":"RESTAURAR"}' http://127.0.0.1:18087/api/snapshot-restore.php
expect_status 200 http://127.0.0.1:18087/api/membership.php
start_server true 1
expect_status 200 http://127.0.0.1:18087/
grep -q 'window.__NOLVYA_BOOTSTRAP__' /tmp/nolvya-http-response.json
if grep -q 'Tudo que importa' /tmp/nolvya-http-response.json; then
  echo 'Authenticated user was shown the public landing page'
  exit 1
fi
expect_status 419 -X POST -H 'Content-Type: application/json' -d '{"snapshotId":1,"version":3,"confirmation":"RESTAURAR"}' http://127.0.0.1:18087/api/snapshot-restore.php
expect_status 405 -X DELETE http://127.0.0.1:18087/api/snapshot-restore.php
expect_status 200 http://127.0.0.1:18087/api/membership.php
grep -q '"level":1' /tmp/nolvya-http-response.json
expect_status 403 'http://127.0.0.1:18087/api/membership.php?action=report'
expect_status 403 'http://127.0.0.1:18087/api/membership.php?action=export&level=3'
expect_status 403 'http://127.0.0.1:18087/api/membership.php?action=backup'
expect_status 405 -X POST http://127.0.0.1:18087/api/membership.php
echo "PASS: public landing, normal login, Google UI removed and OAuth disabled safely, authenticated app, HTTP 401/403/419/405"

