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
