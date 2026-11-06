const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const read = filename => fs.readFileSync(filename, 'utf8');
const code = read('public/assets/automations.js');
new vm.Script(code, { filename:'automations.js' });
const fakeWindow = {};
vm.runInNewContext(code, { window:fakeWindow, TextEncoder, console });

const generator = fakeWindow.NolvyaAutomations;
assert.ok(generator?.render);
assert.ok(generator?.buildUserScript);
assert.equal(generator.normalizeMatch('exemplo.com'), '*://exemplo.com/*');
assert.equal(generator.normalizeMatch('http://localhost/*'), 'http://localhost/*');
assert.equal(generator.normalizeMatch('https://*.example.com/test/*'), 'https://*.example.com/test/*');
for (const invalid of ['file:///tmp/script','javascript:alert(1)','https://*/*','https://example..com/*','*://localhost/*']) {
  assert.throws(() => generator.normalizeMatch(invalid), undefined, invalid);
}

const file = generator.buildUserScript({
  title:'Preencher formulário',
  description:'Automação de teste',
  match:'https://exemplo.com/*',
  code:'document.body.dataset.ativo = "sim";'
});
assert.equal(file.filename, 'preencher-formulario.user.js');
assert.match(file.source, /^\/\/ ==UserScript==$/m);
assert.match(file.source, /\/\/ @name Preencher formulário/);
assert.match(file.source, /\/\/ @match https:\/\/exemplo\.com\/\*/);
assert.match(file.source, /\/\/ @grant none/);
assert.match(file.source, /document.body.dataset.ativo = "sim";/);
assert.throws(() => generator.buildUserScript({...{
  title:'Teste seguro', match:'https://exemplo.com/*',
  code:'// ==UserScript==\nconsole.log("bad");'
}}), /cabeçalho/);
assert.throws(() => generator.buildUserScript({
  title:'abc',match:'https://exemplo.com/*', code:'x'.repeat(100001)
}), /100 KB/);

const webStore = 'https://chromewebstore.google.com/detail/pacific-automate/gmmfnnoghpfjnligdlfepkoaiplomhbo?authuser=2&hl=pt-BR';
assert.ok(code.includes(webStore), 'Link oficial enviado pelo usuário');
assert.match(code, /target="_blank" rel="noopener noreferrer"/);
assert.match(code, /URL\.createObjectURL/);
assert.match(code, /navigator\.clipboard/);
for (const forbidden of ['fetch(', 'XMLHttpRequest', 'localStorage', 'sessionStorage', 'indexedDB', '/api/automations.php', 'MIGRATION_REQUIRED', 'data-auto-action="review"', 'auto-search', 'Explorar', 'Minhas automações']) {
  assert.ok(!code.includes(forbidden), 'Gerador não deve usar: '+forbidden);
}
const api = read('public/api/automations.php');
assert.match(api, /http_response_code\(410\)/);
assert.doesNotMatch(api, /AutomationLibrary::|Database::|file_get_contents\('php:\/\/input'\)/);

const html = read('resources/NolvyaOne.server.html');
assert.match(html, /i18n\["pt-BR"\]\.nav\.automations = "Automações Beta"/);
assert.match(html, /window\.NolvyaAutomations\.render\(outlet\)/);
const index = read('public/index.php');
assert.match(index, /automations\.js\?v=20261106-galaxies/);
assert.match(index, /automations\.css\?v=20261106-b/);
console.log('Automações Beta — gerador local e link Chrome Web Store: OK');
