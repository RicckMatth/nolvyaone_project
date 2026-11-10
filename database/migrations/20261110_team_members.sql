-- Migração aditiva: não altera users nem user_states.
CREATE TABLE IF NOT EXISTS team_workspaces (
  workspace_id VARCHAR(90) NOT NULL PRIMARY KEY,
  owner_user_id BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_team_workspace_owner FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_team_workspace_owner (owner_user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS team_members (
  workspace_id VARCHAR(90) NOT NULL,
  member_email VARCHAR(190) NOT NULL,
  role ENUM('manager','reader') NOT NULL DEFAULT 'reader',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (workspace_id, member_email),
  INDEX idx_team_member_email (member_email),
  CONSTRAINT fk_team_member_workspace FOREIGN KEY (workspace_id) REFERENCES team_workspaces(workspace_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
