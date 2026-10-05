SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- Drop foreign keys first to allow column modifications
ALTER TABLE relationships
  DROP FOREIGN KEY fk_relationships_source,
  DROP FOREIGN KEY fk_relationships_target;

-- Drop semantic uniqueness constraint as it interferes with tuple swaps
-- Uses a try block or relies on IGNORE for older MySQL versions, but standard ALTER TABLE syntax:
ALTER TABLE relationships
  DROP INDEX uq_relationships_semantic;

-- Modify ID columns to support utf8mb4_bin (Unicode IDs up to 128 chars)
ALTER TABLE entities 
  MODIFY entity_id VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL;

ALTER TABLE relationships
  MODIFY relationship_id VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  MODIFY source_entity_id VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  MODIFY target_entity_id VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL;

-- Recreate foreign keys using the updated column types
ALTER TABLE relationships
  ADD CONSTRAINT fk_relationships_source FOREIGN KEY (workspace_id, source_entity_id) REFERENCES entities(workspace_id, entity_id) ON DELETE CASCADE,
  ADD CONSTRAINT fk_relationships_target FOREIGN KEY (workspace_id, target_entity_id) REFERENCES entities(workspace_id, entity_id) ON DELETE CASCADE;
