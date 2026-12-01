#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
out="$PWD/public/tools/scan/ocr-v1"
mkdir -p "$out"
pack() {
  local pkg="$1" dir="$2" archive
  mkdir -p "$tmp/$dir"
  archive="$(cd "$tmp/$dir" && npm pack --ignore-scripts --silent "$pkg")"
  tar -xzf "$tmp/$dir/$archive" -C "$tmp/$dir"
}
pack tesseract.js@5.1.1 tess
pack tesseract.js-core@5.1.1 core
pack @tesseract.js-data/por@1.0.0 por
pack @tesseract.js-data/eng@1.0.0 eng
pack exceljs@4.4.0 excel
cp "$tmp/tess/package/dist/tesseract.min.js" "$tmp/tess/package/dist/worker.min.js" "$out/"
cp "$tmp/core/package/"*.wasm* "$out/"
cp "$tmp/por/package/4.0.0_best_int/por.traineddata.gz" "$out/"
cp "$tmp/eng/package/4.0.0_best_int/eng.traineddata.gz" "$out/"
cp "$tmp/excel/package/dist/exceljs.min.js" "$out/"
for dir in tess core por eng excel; do
  for license in "$tmp/$dir/package"/LICENSE* "$tmp/$dir/package"/NOTICE*; do
    if [ -f "$license" ]; then cp "$license" "$out/$dir-$(basename "$license")"; fi
  done
done
test -s "$out/tesseract.min.js" && test -s "$out/worker.min.js" && test -s "$out/por.traineddata.gz" && test -s "$out/eng.traineddata.gz" && test -s "$out/exceljs.min.js"
