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
  assert.match(index, /app\/Bootstrap\.php/);
  assert.match(index, /resources\/app-shell\.html/);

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
