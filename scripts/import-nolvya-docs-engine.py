#!/usr/bin/env python3
"""Import a verified CI build into a versioned directory, preserving the previous engine."""
import hashlib
import json
import re
import shutil
import sys
from pathlib import Path

root = Path("public/tools/wordcraft")
manifest = root / "docs-engine.json"
patch = Path("scripts/nolvya_docs_theme.py")

def digest(p):
    return hashlib.file_digest(p.open("rb"), "sha256").hexdigest()

def verify():
    m = json.loads(manifest.read_text())
    folder = m["directory"]
    assert re.fullmatch(r"engine-[a-f0-9]{12}", folder)
    assert m["patch_sha256"] == digest(patch), "Engine does not match current source patch"
    for name, sha in m["files"].items():
        p = Path(name)
        assert not p.is_absolute() and ".." not in p.parts
        assert digest(root / folder / p) == sha, name
    html = (root / folder / "index.html").read_text()
    assert "Nolvya Docs" in html and "tool-cloud-bridge.js" in html
    assert "wordcraft-web-cbf2749e5f9ce197" not in html, "Old engine still referenced"
    assert folder in (root / "index.html").read_text()
    print("Nolvya Docs bundle verified:", folder)

if sys.argv[1:] == ["--verify"]:
    verify()
    sys.exit(0)

source = Path(sys.argv[1]).resolve()
sha = sys.argv[2]
assert re.fullmatch(r"[a-f0-9]{40}", sha)
folder = "engine-" + sha[:12]
dest = root / folder
assert not dest.exists(), "Engine already imported"
html = (source / "index.html").read_text()
assert "Nolvya Docs" in html and "wordcraft_canvas" in html
assert "wordcraft-web-cbf2749e5f9ce197" not in html
wasms = list(source.rglob("*.wasm"))
assert wasms and all(p.stat().st_size > 0 for p in wasms)
assert any(p.stat().st_size > 1_000_000 for p in wasms)
for p in source.rglob("*"):
    assert not p.is_symlink()
    if p.is_file():
        assert p.stat().st_size < 100_000_000, "GitHub file limit: " + p.name
        assert not any(x.startswith(".") for x in p.relative_to(source).parts)
        assert p.suffix.lower() in {".html",".js",".wasm",".ico",".svg",".css",".png",".json",".woff",".woff2",".txt",".map",".webp",".jpg",".jpeg",".otf",".ttf"}, p
shutil.copytree(source, dest)
html = re.sub(r'<html\s+lang="[^"]+"', '<html lang="pt-BR"', html, count=1)
html = re.sub(r'<link\b[^>]*\brel="icon"[^>]*>', '', html, flags=re.I)
assert "</head>" in html and "</body>" in html
html = html.replace("</head>", '<link rel="icon" type="image/svg+xml" href="../nolvya-icon.svg">\n<script src="/assets/tool-cloud-bridge.js?v=20261206-engine2" defer></script>\n</head>', 1)
# The upstream page API is installed as the WebAssembly application starts.
html = html.replace("</body>", """<script>
(() => {
  const options = new URLSearchParams(location.search);
  const mode = options.get('theme');
  const isNew = options.get('nolvya') === 'new';
  if (!['light','dark'].includes(mode) && !isNew) return;
  const deadline = performance.now() + 60000;
  async function launch() {
    if (!window.wordcraft?.execute || document.getElementById('wordcraft_loading')) {
      if (performance.now() < deadline) setTimeout(launch, 150);
      return;
    }
    try {
      if (['light','dark'].includes(mode)) await window.wordcraft.execute('ui.theme', {value: mode});
      if (isNew) await window.wordcraft.execute('file.new', {});
    } catch (error) { console.warn('Nolvya Docs: use os comandos do editor.', error); }
  }
  launch();
})();
</script>
</body>""", 1)
(dest / "index.html").write_text(html)
# Preserve the stable URL, but route a plain visit to the new workspace.
# Explicit editor/query/host links still open the compiled editor.
(root / "index.html").write_text("""<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Nolvya Docs</title><link rel="icon" href="./nolvya-icon.svg"><script>
const q = new URLSearchParams(location.search);
const target = q.size ? './FOLDER/index.html' : './home.html';
location.replace(target + location.search + location.hash);
</script></head><body><a href="./home.html">Abrir Nolvya Docs</a></body></html>
""".replace("FOLDER",folder))
home = root / "home.html"
s = home.read_text()
s = s.replace("href=\"./index.html\"", "href=\"./index.html?editor=1\"")
s = s.replace("['open-editor','./index.html']", "['open-editor','./index.html?editor=1']")
home.write_text(s)
files = {p.relative_to(dest).as_posix(): digest(p) for p in sorted(dest.rglob("*")) if p.is_file()}
manifest.write_text(json.dumps({"source_sha": sha, "directory": folder, "patch_sha256": digest(patch), "files": files}, indent=2) + "\n")
verify()
