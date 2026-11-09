const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const script = fs.readFileSync(path.join(root, 'public/assets/home-galaxy.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'public/assets/app.css'), 'utf8');
const layout = fs.readFileSync(path.join(root, 'resources/app-shell.html'), 'utf8');

assert.match(script, /count:\s*mobile\s*\?\s*950\s*:\s*2850/);
assert.match(script, /arms:\s*4/);
assert.match(script, /Math\.min\(window\.devicePixelRatio/);
assert.match(script, /IntersectionObserver/);
assert.match(script, /prefers-reduced-motion/);
assert.match(script, /drawImage\(sprites\[p\.color\]/);
assert.match(css, /\.home-nebula\{[^}]*z-index:0;[^}]*opacity:1\}/);
assert.match(layout, /assets\/home-galaxy\.js/);
console.log('OK: home galaxy contracts');
