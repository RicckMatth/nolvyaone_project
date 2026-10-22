-- Additive migration. Execute explicitly after a verified database backup.
CREATE TABLE IF NOT EXISTS spreadsheet_workbooks (
 id CHAR(32) NOT NULL,
 workspace_id BIGINT UNSIGNED NOT NULL,
 name VARCHAR(120) NOT NULL,
 version INT UNSIGNED NOT NULL DEFAULT 1,
 payload LONGTEXT NOT NULL,
 created_by BIGINT UNSIGNED NOT NULL,
 updated_by BIGINT UNSIGNED NOT NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 deleted_at DATETIME NULL,
 PRIMARY KEY(id),
 KEY idx_sheets_workspace (workspace_id, deleted_at, updated_at),
 CONSTRAINT fk_sheets_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS spreadsheet_revisions (
 workbook_id CHAR(32) NOT NULL,
 version INT UNSIGNED NOT NULL,
 payload LONGTEXT NOT NULL,
 created_by BIGINT UNSIGNED NOT NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(workbook_id, version),
 CONSTRAINT fk_sheet_revisions_workbook FOREIGN KEY (workbook_id) REFERENCES spreadsheet_workbooks(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
