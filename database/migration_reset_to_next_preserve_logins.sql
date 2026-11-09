-- Nolvya One Next: reset de dados de trabalho preservando contas de login.
-- Executar SOMENTE após confirmar o backup completo do cPanel.
-- Este script não lê nem expõe senhas: preserva apenas os hashes existentes.
-- O script mantém id, e-mail, hash e datas das contas; recria o restante do banco.

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS nolvya_login_backup (
  id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
  email VARCHAR(190) NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO nolvya_login_backup (id, email, display_name, password_hash, created_at, updated_at)
SELECT id, email, name, password_hash, created_at, updated_at
FROM users
ON DUPLICATE KEY UPDATE
  email = VALUES(email),
  display_name = VALUES(display_name),
  password_hash = VALUES(password_hash),
  created_at = VALUES(created_at),
  updated_at = VALUES(updated_at);

SET @db = DATABASE();
SELECT GROUP_CONCAT(
  CONCAT('DROP TABLE IF EXISTS `', table_name, '`')
  SEPARATOR ';'
) INTO @drop_sql
FROM information_schema.tables
WHERE table_schema = @db
  AND table_name NOT IN ('users', 'nolvya_login_backup');

SET @drop_sql = IFNULL(@drop_sql, 'SELECT 1');
PREPARE drop_stmt FROM @drop_sql;
EXECUTE drop_stmt;
DEALLOCATE PREPARE drop_stmt;

DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(190) NOT NULL UNIQUE,
  display_name VARCHAR(100) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO users (id, email, display_name, password_hash, created_at, updated_at)
SELECT id, email, display_name, password_hash, created_at, updated_at
FROM nolvya_login_backup;

SELECT COALESCE(MAX(id), 0) + 1 INTO @next_id FROM nolvya_login_backup;
SET @alter_sql = CONCAT('ALTER TABLE users AUTO_INCREMENT = ', @next_id);
PREPARE alter_stmt FROM @alter_sql;
EXECUTE alter_stmt;
DEALLOCATE PREPARE alter_stmt;

CREATE TABLE user_states (
  user_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
  version INT UNSIGNED NOT NULL DEFAULT 1,
  payload LONGTEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_next_state_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE auth_attempts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  identity_digest CHAR(64) NOT NULL,
  ip_digest CHAR(64) NOT NULL,
  attempted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_auth_identity_time (identity_digest, attempted_at),
  INDEX idx_auth_ip_time (ip_digest, attempted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- Verificação esperada: a contagem abaixo deve coincidir com a contagem antiga de users.
SELECT COUNT(*) AS preserved_login_count FROM users;
