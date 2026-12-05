'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('migration guard covers the Next application and login-preserving reset', () => {
  for (const file of [
    'app/Bootstrap.php',
    'app/State.php',
    'app/Auth.php',
    'public/index.php',
    'public/legacy.php',
    'public/pulse.php',
    'resources/welcome.php',
    'public/api/state.php',
    'resources/app-shell.html',
    'resources/auth-layout.php',
    'public/assets/app.js',
    'public/assets/home-galaxy.js',
    'database/schema.sql',
    'database/migration_reset_to_next_preserve_logins.sql',
  ]) {
    assert.ok(fs.existsSync(path.join(root, file)), file);
  }

  const index = read('public/index.php');
  assert.match(index, /app\/Auth\.php/);
  // The old entry point now delegates to the preserved legacy renderer.
  assert.match(index, /require\s+__DIR__\s*\.\s*['"]\/legacy\.php['"]/);
  const legacy = read('public/legacy.php');
  assert.match(legacy, /app\/Auth\.php/);
  assert.match(legacy, /currentUserId\(\)/);
  assert.match(legacy, /resources\/welcome\.php/);
  assert.match(legacy, /resources\/app-shell\.html/);
  assert.match(legacy, /getVisibleState\(\$uid\)/);
  assert.match(legacy, /csrf\(\)/);
  assert.match(legacy, /secureHeaders\(\)/);

  const auth = read('app/Auth.php');
  assert.match(auth, /password_hash/);
  assert.match(auth, /password_verify/);

  const schema = read('database/schema.sql');
  assert.match(schema, /display_name/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS user_states/);

  const migration = read('database/migration_reset_to_next_preserve_logins.sql');
  assert.match(migration, /nolvya_login_backup/);
  assert.match(migration, /password_hash/);
  assert.match(migration, /FOREIGN_KEY_CHECKS/);
});

test('Pulse activation preserves the legacy fallback, auth and original tool engines', () => {
  const index = read('public/index.php');
  assert.match(index, /currentUserId\(\)\s*!==\s*null\s*&&\s*config\('NOLVYA_PULSE_ENABLED','0'\)\s*===\s*'1'/);
  assert.match(index, /if\s*\(\$pulseReady\)\s*\{\s*require\s+__DIR__\s*\.\s*['"]\/pulse\.php['"];\s*exit;/);
  assert.match(index, /\$pulseReady=false;/);
  assert.match(index, /require\s+__DIR__\s*\.\s*['"]\/legacy\.php['"];\s*$/);
  const pulse = read('public/pulse.php');
  assert.match(pulse, /requireUser\(\)/);
  assert.match(pulse, /pulseRegistry\(db\(\),\$uid\)/);
  assert.match(pulse, /resources\/pulse-shell\.html/);
  assert.match(pulse, /csrf\(\)/);
  assert.match(pulse, /JSON_HEX_TAG/);
  const shell = read('resources/pulse-shell.html');
  assert.match(shell, /assets\/pulse\.js/);
  assert.match(shell, /assets\/pulse\.css/);
  const migration = read('database/migrations/20261205_pulse.sql');
  for (const table of ['pulse_spaces','pulse_preferences','pulse_members','pulse_invites','pulse_files']) {
    assert.ok(index.includes(table), 'missing readiness check: '+table);
    assert.ok(migration.includes('CREATE TABLE IF NOT EXISTS '+table), 'missing migration: '+table);
  }
  assert.doesNotMatch(migration, /\b(?:DROP|TRUNCATE|DELETE\s+FROM)\b/i);
  const tools = read('public/assets/pulse.js');
  for (const slug of ['wordcraft','gridcraft','deckcraft','pdfcraft','figcraft','vectorcraft','lightcraft','designcraft','materialcraft','grapesjs','scan']) {
    assert.ok(fs.existsSync(path.join(root,'public/tools',slug,'index.html')), 'missing engine: '+slug);
    assert.ok(tools.includes(slug), 'missing catalog entry: '+slug);
  }
});
