#!/usr/bin/env bash
set -euo pipefail
[[ "${NOLVYA_TEST_DB:-}" == nolvya_ci_test && "${APP_ENV:-}" == testing && "${DB_DATABASE:-}" == nolvya_ci_test && "${DB_HOST:-}" == 127.0.0.1 ]] || exit 2
tmp="$(mktemp -d)"
a=""
b=""
cleanup() {
  [[ -z "$a" ]] || kill "$a" 2>/dev/null || true
  [[ -z "$b" ]] || kill "$b" 2>/dev/null || true
  rm -rf "$tmp"
}
trap cleanup EXIT
php tests/concurrent_save_worker.php A "$tmp" > "$tmp/a" 2>&1 &
a=$!
php tests/concurrent_save_worker.php B "$tmp" > "$tmp/b" 2>&1 &
b=$!
for _ in {1..200}; do
  [[ -f "$tmp/ready-A" && -f "$tmp/ready-B" ]] && break
  sleep 0.05
done
[[ -f "$tmp/ready-A" && -f "$tmp/ready-B" ]] || { echo 'Workers did not become ready'; cat "$tmp/a" "$tmp/b"; exit 1; }
cmp "$tmp/ready-A" "$tmp/ready-B"
baseline="$(cat "$tmp/ready-A")"
touch "$tmp/go"
wait "$a"
a=""
wait "$b"
b=""
cat "$tmp/a" "$tmp/b"
[[ "$(grep -h -c '^SUCCESS:' "$tmp/a" "$tmp/b" | awk '{s+=$1} END {print s+0}')" == 1 ]] || exit 1
[[ "$(grep -h -c '^CONFLICT:' "$tmp/a" "$tmp/b" | awk '{s+=$1} END {print s+0}')" == 1 ]] || exit 1
winner="$(sed -n 's/^SUCCESS:\([AB]\):[0-9][0-9]*$/\1/p' "$tmp/a" "$tmp/b")"
[[ "$winner" == A || "$winner" == B ]] || { echo 'Unrecognized winning worker'; exit 1; }
php tests/concurrent_save_verify.php "$winner" "$baseline"
echo "PASS: two independent concurrent writers produced one commit and one version conflict"
