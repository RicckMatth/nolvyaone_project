#!/usr/bin/env bash
set -euo pipefail
[[ "${NOLVYA_TEST_DB:-}" == nolvya_ci_test && "${APP_ENV:-}" == testing ]] || exit 2
tmp="$(mktemp -d)"
cleanup() {
  rm -f /tmp/nolvya-ready-A /tmp/nolvya-ready-B /tmp/nolvya-go
  rm -rf "$tmp"
}
trap cleanup EXIT
rm -f /tmp/nolvya-ready-A /tmp/nolvya-ready-B /tmp/nolvya-go
php tests/concurrent_save_worker.php A > "$tmp/a" 2>&1 &
a=$!
php tests/concurrent_save_worker.php B > "$tmp/b" 2>&1 &
b=$!
for _ in {1..200}; do
  [[ -f /tmp/nolvya-ready-A && -f /tmp/nolvya-ready-B ]] && break
  sleep 0.05
done
[[ -f /tmp/nolvya-ready-A && -f /tmp/nolvya-ready-B ]] || { echo 'Workers did not become ready'; exit 1; }
cmp /tmp/nolvya-ready-A /tmp/nolvya-ready-B
touch /tmp/nolvya-go
wait "$a"
wait "$b"
cat "$tmp/a" "$tmp/b"
[[ "$(grep -h -c '^SUCCESS:' "$tmp/a" "$tmp/b" | awk '{s+=$1} END {print s+0}')" == 1 ]] || exit 1
[[ "$(grep -h -c '^CONFLICT:' "$tmp/a" "$tmp/b" | awk '{s+=$1} END {print s+0}')" == 1 ]] || exit 1
echo "PASS: two independent concurrent writers produced one commit and one version conflict"
