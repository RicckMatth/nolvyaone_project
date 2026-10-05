SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE TABLE IF NOT EXISTS entities (
  id BIGINT UNSIGNED AUTO_INCREMENT,
  workspace_id BIGINT UNSIGNED NOT NULL,
  entity_id VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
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
  relationship_id VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  position INT UNSIGNED NOT NULL,
  source_entity_id VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  target_entity_id VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  relationship_type VARCHAR(32) NOT NULL,
  created_at DATETIME(3) NOT NULL,
  payload_json LONGTEXT NOT NULL,
  payload_hash CHAR(64) NOT NULL,
  PRIMARY KEY(id),
  UNIQUE KEY uq_relationships_id (workspace_id, relationship_id),
  UNIQUE KEY uq_relationships_semantic (workspace_id, source_entity_id, target_entity_id, relationship_type),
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
