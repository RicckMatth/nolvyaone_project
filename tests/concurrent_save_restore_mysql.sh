#!/usr/bin/env bash
set -euo pipefail
[[ "${NOLVYA_TEST_DB:-}" == nolvya_ci_test && "${APP_ENV:-}" == testing && "${DB_DATABASE:-}" == nolvya_ci_test && "${DB_HOST:-}" == 127.0.0.1 ]] || exit 2
tmp="$(mktemp -d)"
a=""; r=""
cleanup(){ [[ -z "$a" ]] || kill "$a" 2>/dev/null || true; [[ -z "$r" ]] || kill "$r" 2>/dev/null || true; rm -rf "$tmp"; }
trap cleanup EXIT
php tests/concurrent_save_worker.php S "$tmp" > "$tmp/s" 2>&1 & a=$!
php tests/concurrent_save_worker.php R "$tmp" > "$tmp/r" 2>&1 & r=$!
for _ in {1..200}; do
  [[ -f "$tmp/ready-S" && -f "$tmp/ready-R" ]] && break
  sleep 0.05
done
[[ -f "$tmp/ready-S" && -f "$tmp/ready-R" ]] || { cat "$tmp/s" "$tmp/r"; exit 1; }
cmp "$tmp/ready-S" "$tmp/ready-R"
previous="$(cat "$tmp/ready-S")"
touch "$tmp/go"
rc_a=0; rc_r=0
wait "$a" || rc_a=$?
a=""
wait "$r" || rc_r=$?
r=""
cat "$tmp/s" "$tmp/r"
if [[ "$rc_a" -ne 0 || "$rc_r" -ne 0 ]]; then echo "Worker errors: S=$rc_a R=$rc_r"; exit 1; fi
[[ "$(grep -h -c '^SUCCESS:' "$tmp/s" "$tmp/r" | awk '{s+=$1} END {print s+0}')" == 1 ]] || exit 1
[[ "$(grep -h -c '^CONFLICT:' "$tmp/s" "$tmp/r" | awk '{s+=$1} END {print s+0}')" == 1 ]] || exit 1
winner="$(sed -n 's/^SUCCESS:\([SR]\):[0-9][0-9]*$/\1/p' "$tmp/s" "$tmp/r")"
[[ "$winner" == S || "$winner" == R ]] || exit 1
php tests/concurrent_save_restore_verify.php "$winner" "$previous"
echo "PASS: simultaneous save versus restore allowed precisely one winner"
