SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- Modify ID columns to support utf8mb4_bin (Unicode IDs up to 128 chars)
ALTER TABLE entities 
  MODIFY entity_id VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL;

ALTER TABLE relationships
  MODIFY relationship_id VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  MODIFY source_entity_id VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  MODIFY target_entity_id VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL;

-- Remove semantic uniqueness constraint as it interferes with tuple swaps
-- Safe to ignore if it doesn't exist
DROP INDEX uq_relationships_semantic ON relationships;
