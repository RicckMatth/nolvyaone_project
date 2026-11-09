'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('migration guard preserves production landing, galaxy and workspace contracts', () => {
  for (const file of [
    'resources/welcome.php',
    'resources/NolvyaOne.server.html',
    'public/index.php',
    'app/bootstrap.php',
    'app/WorkspaceRepository.php',
    'database/schema.sql',
    'public/assets/galaxias-vivas.js',
    'public/assets/one-universe.js',
  ]) {
    assert.ok(fs.existsSync(path.join(root, file)), file);
  }

  const index = read('public/index.php');
  assert.match(index, /app\/bootstrap\.php/);
  assert.match(index, /resources\/NolvyaOne\.server\.html/);

  const bootstrap = read('app/bootstrap.php');
  assert.match(bootstrap, /WorkspaceRepository\.php/);
  assert.match(bootstrap, /Auth\.php/);

  const schema = read('database/schema.sql');
  assert.match(schema, /workspace_states/);
  assert.doesNotMatch(schema, /CREATE TABLE IF NOT EXISTS user_states/);

  const galaxy = read('public/assets/galaxias-vivas.js');
  assert.match(galaxy, /Galáxias Vivas/);
});
