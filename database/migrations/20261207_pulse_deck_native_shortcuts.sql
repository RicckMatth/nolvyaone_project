-- Migração aditiva: armazena só o catálogo publicado de cada PC.
CREATE TABLE IF NOT EXISTS pulse_deck_catalogs (
  device_id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,
  payload TEXT NOT NULL,
  updated_at BIGINT UNSIGNED NOT NULL,
  FOREIGN KEY (device_id) REFERENCES pulse_deck_devices(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Inventário opcional: somente identificador do dispositivo, nome e tipo de cada app.
CREATE TABLE IF NOT EXISTS pulse_deck_app_catalogs (
  device_id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,
  payload MEDIUMTEXT NOT NULL,
  updated_at BIGINT UNSIGNED NOT NULL,
  FOREIGN KEY (device_id) REFERENCES pulse_deck_devices(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
