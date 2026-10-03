<?php
declare(strict_types=1);

$dbPath = __DIR__ . '/database/database.sqlite';
if (file_exists($dbPath)) {
    unlink($dbPath);
}

$pdo = new PDO('sqlite:' . $dbPath);
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

$schema = <<<SQL
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS workspaces (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id TEXT NOT NULL UNIQUE,
  owner_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'pt-BR',
  timezone TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  deleted_at DATETIME NULL
);

CREATE TABLE IF NOT EXISTS workspace_members (
  workspace_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  role TEXT NOT NULL DEFAULT 'member',
  created_at DATETIME NOT NULL,
  PRIMARY KEY (workspace_id, user_id)
);

CREATE TABLE IF NOT EXISTS workspace_states (
  workspace_id INTEGER PRIMARY KEY,
  version INTEGER NOT NULL DEFAULT 0,
  payload TEXT NULL,
  updated_by INTEGER NULL,
  updated_at DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS workspace_preferences (
  workspace_id INTEGER PRIMARY KEY,
  onboarding_complete INTEGER NOT NULL DEFAULT 0,
  onboarding_data TEXT NULL,
  updated_at DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS user_tutorial_preferences (
  user_id INTEGER NOT NULL,
  workspace_id INTEGER NOT NULL,
  page_key TEXT NOT NULL,
  dismissed INTEGER NOT NULL DEFAULT 0,
  completed_at DATETIME NULL,
  updated_at DATETIME NOT NULL,
  PRIMARY KEY (user_id, workspace_id, page_key)
);
SQL;

$pdo->exec($schema);

// Insert dummy user and workspace
$pdo->exec("INSERT INTO users (public_id, name, email, password_hash, created_at, updated_at) VALUES ('usr_fake123', 'Usuário Teste', 'teste@nolvya.com', '...', datetime('now'), datetime('now'))");
$pdo->exec("INSERT INTO workspaces (public_id, owner_id, name, created_at, updated_at) VALUES ('ws_fake123', 1, 'Meu Espaço Teste', datetime('now'), datetime('now'))");
$pdo->exec("INSERT INTO workspace_members (workspace_id, user_id, role, created_at) VALUES (1, 1, 'owner', datetime('now'))");
$pdo->exec("INSERT INTO workspace_states (workspace_id, version, payload, updated_by, updated_at) VALUES (1, 0, '{}', 1, datetime('now'))");
$pdo->exec("INSERT INTO workspace_preferences (workspace_id, onboarding_complete, updated_at) VALUES (1, 1, datetime('now'))");

echo "Database created successfully!\n";
