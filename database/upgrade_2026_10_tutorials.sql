-- Nolvya One — tutorial guiado por usuário e por página
-- Execute uma única vez em instalações existentes.
SET NAMES utf8mb4;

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
