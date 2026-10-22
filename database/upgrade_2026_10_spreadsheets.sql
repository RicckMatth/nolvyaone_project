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
