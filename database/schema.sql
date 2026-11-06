SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id CHAR(32) NOT NULL,
  name VARCHAR(80) NOT NULL,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_public_id (public_id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS workspaces (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id CHAR(32) NOT NULL,
  owner_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  locale VARCHAR(20) NOT NULL DEFAULT 'pt-BR',
  timezone VARCHAR(64) NOT NULL DEFAULT 'America/Sao_Paulo',
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_workspaces_public_id (public_id),
  KEY idx_workspaces_owner (owner_id),
  CONSTRAINT fk_workspaces_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS workspace_members (
  workspace_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  role ENUM('owner','admin','member','viewer') NOT NULL DEFAULT 'member',
  created_at DATETIME NOT NULL,
  PRIMARY KEY (workspace_id, user_id),
  KEY idx_workspace_members_user (user_id),
  CONSTRAINT fk_workspace_members_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
  CONSTRAINT fk_workspace_members_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS workspace_states (
  workspace_id BIGINT UNSIGNED NOT NULL,
  version INT UNSIGNED NOT NULL DEFAULT 0,
  payload LONGTEXT NULL,
  updated_by BIGINT UNSIGNED NULL,
  updated_at DATETIME NOT NULL,
  PRIMARY KEY (workspace_id),
  KEY idx_workspace_states_updated_by (updated_by),
  CONSTRAINT fk_workspace_states_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
  CONSTRAINT fk_workspace_states_user FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS workspace_preferences (
  workspace_id BIGINT UNSIGNED NOT NULL,
  onboarding_complete TINYINT(1) NOT NULL DEFAULT 0,
  onboarding_data LONGTEXT NULL,
  updated_at DATETIME NOT NULL,
  PRIMARY KEY (workspace_id),
  CONSTRAINT fk_workspace_preferences_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS workspace_server_snapshots (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  workspace_id BIGINT UNSIGNED NOT NULL,
  state_version INT UNSIGNED NOT NULL,
  payload LONGTEXT NOT NULL,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_workspace_snapshot_version (workspace_id, state_version),
  KEY idx_workspace_snapshot_workspace (workspace_id, created_at),
  CONSTRAINT fk_workspace_snapshots_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS auth_attempts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email_hash CHAR(64) NOT NULL,
  ip_hash CHAR(64) NOT NULL,
  success TINYINT(1) NOT NULL DEFAULT 0,
  attempted_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  KEY idx_auth_attempts_lookup (email_hash, ip_hash, attempted_at),
  KEY idx_auth_attempts_time (attempted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_tutorial_preferences (
  user_id BIGINT UNSIGNED NOT NULL,
  workspace_id BIGINT UNSIGNED NOT NULL,
  page_key VARCHAR(80) NOT NULL,
  dismissed TINYINT(1) NOT NULL DEFAULT 0,
  completed_at DATETIME NULL,
  updated_at DATETIME NOT NULL,
  PRIMARY KEY (user_id, workspace_id, page_key),
  KEY idx_tutorial_workspace (workspace_id, page_key),
  CONSTRAINT fk_tutorial_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_tutorial_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NULL,
  workspace_id BIGINT UNSIGNED NULL,
  event_type VARCHAR(80) NOT NULL,
  ip_address VARCHAR(45) NOT NULL,
  metadata LONGTEXT NULL,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  KEY idx_audit_user (user_id, created_at),
  KEY idx_audit_workspace (workspace_id, created_at),
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_audit_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS entities (
  id BIGINT UNSIGNED AUTO_INCREMENT,
  workspace_id BIGINT UNSIGNED NOT NULL,
  entity_id VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  entity_type VARCHAR(32) NOT NULL,
  position INT UNSIGNED NOT NULL,
  display_name VARCHAR(255) NOT NULL,
  status VARCHAR(64) NOT NULL,
  archived TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  payload_json LONGTEXT NOT NULL,
  payload_hash CHAR(64) NOT NULL,
  PRIMARY KEY(id),
  UNIQUE KEY uq_entities_id (workspace_id, entity_id),
  KEY idx_entities_type_archived (workspace_id, entity_type, archived),
  KEY idx_entities_status (workspace_id, status),
  KEY idx_entities_type_position (workspace_id, entity_type, position),
  CONSTRAINT fk_entities_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS relationships (
  id BIGINT UNSIGNED AUTO_INCREMENT,
  workspace_id BIGINT UNSIGNED NOT NULL,
  relationship_id VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  position INT UNSIGNED NOT NULL,
  source_entity_id VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  target_entity_id VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  relationship_type VARCHAR(32) NOT NULL,
  created_at DATETIME(3) NOT NULL,
  payload_json LONGTEXT NOT NULL,
  payload_hash CHAR(64) NOT NULL,
  PRIMARY KEY(id),
  UNIQUE KEY uq_relationships_id (workspace_id, relationship_id),
  KEY idx_relationships_source (workspace_id, source_entity_id),
  KEY idx_relationships_target (workspace_id, target_entity_id),
  KEY idx_relationships_type (workspace_id, relationship_type),
  CONSTRAINT fk_relationships_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
  CONSTRAINT fk_relationships_source FOREIGN KEY (workspace_id, source_entity_id) REFERENCES entities(workspace_id, entity_id) ON DELETE CASCADE,
  CONSTRAINT fk_relationships_target FOREIGN KEY (workspace_id, target_entity_id) REFERENCES entities(workspace_id, entity_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS workspace_domain_projection (
  workspace_id BIGINT UNSIGNED NOT NULL,
  state_version INT UNSIGNED NOT NULL,
  entity_count INT UNSIGNED NOT NULL,
  relationship_count INT UNSIGNED NOT NULL,
  projected_at DATETIME NOT NULL,
  PRIMARY KEY (workspace_id),
  CONSTRAINT fk_projection_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Nolvya One spreadsheets (additive and idempotent).
-- DBA approval required. Backup production first. Do NOT run automatically on deployment.
-- Compatible with MySQL 8 and InnoDB MariaDB installations.
CREATE TABLE IF NOT EXISTS workspace_spreadsheets (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  workspace_id BIGINT UNSIGNED NOT NULL,
  public_id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  title VARCHAR(160) NOT NULL,
  project_id VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL,
  payload_json LONGTEXT NOT NULL,
  version INT UNSIGNED NOT NULL DEFAULT 1,
  favorite TINYINT(1) NOT NULL DEFAULT 0,
  archived TINYINT(1) NOT NULL DEFAULT 0,
  created_by BIGINT UNSIGNED NOT NULL,
  updated_by BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_spreadsheet_workspace_public (workspace_id, public_id),
  KEY idx_spreadsheet_workspace_modified (workspace_id, updated_at),
  KEY idx_spreadsheet_workspace_project (workspace_id, project_id),
  CONSTRAINT fk_spreadsheet_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
  CONSTRAINT fk_spreadsheet_created_by FOREIGN KEY (created_by) REFERENCES users(id),
  CONSTRAINT fk_spreadsheet_updated_by FOREIGN KEY (updated_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS workspace_spreadsheet_revisions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  spreadsheet_id BIGINT UNSIGNED NOT NULL,
  version INT UNSIGNED NOT NULL,
  title VARCHAR(160) NOT NULL,
  project_id VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL,
  payload_json LONGTEXT NOT NULL,
  favorite TINYINT(1) NOT NULL DEFAULT 0,
  archived TINYINT(1) NOT NULL DEFAULT 0,
  recorded_by BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_spreadsheet_revision (spreadsheet_id, version),
  CONSTRAINT fk_revision_spreadsheet FOREIGN KEY (spreadsheet_id) REFERENCES workspace_spreadsheets(id) ON DELETE CASCADE,
  CONSTRAINT fk_revision_actor FOREIGN KEY (recorded_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- Automações Beta / Pacific Automate — migração aditiva, idempotente.
-- Antes de executar: backup do banco e aprovação do DBA.
-- Deploy de código NÃO aplica este SQL automaticamente.
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS community_automations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  owner_user_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(120) NOT NULL,
  description VARCHAR(1000) NOT NULL DEFAULT '',
  match_pattern VARCHAR(255) NOT NULL,
  script_code MEDIUMTEXT NOT NULL,
  status ENUM('draft','pending','approved','rejected') NOT NULL DEFAULT 'draft',
  revision INT UNSIGNED NOT NULL DEFAULT 1,
  reviewed_by BIGINT UNSIGNED NULL,
  reviewed_at DATETIME NULL,
  review_notes VARCHAR(1000) NULL,
  published_at DATETIME NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_community_automations_public (public_id),
  KEY idx_community_automations_owner (owner_user_id,updated_at),
  KEY idx_community_automations_publication (status,published_at),
  CONSTRAINT fk_community_automations_owner FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT fk_community_automations_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS community_automation_reviews (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  automation_id BIGINT UNSIGNED NOT NULL,
  revision INT UNSIGNED NOT NULL,
  admin_user_id BIGINT UNSIGNED NOT NULL,
  decision ENUM('approved','rejected') NOT NULL,
  notes VARCHAR(1000) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  KEY idx_community_automation_reviews_item (automation_id,created_at),
  CONSTRAINT fk_community_automation_reviews_item FOREIGN KEY (automation_id) REFERENCES community_automations(id) ON DELETE CASCADE,
  CONSTRAINT fk_community_automation_reviews_admin FOREIGN KEY (admin_user_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
