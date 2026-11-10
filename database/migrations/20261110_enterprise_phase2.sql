-- Optional pre-provisioning; the application creates this isolated table on first authorized upload.
CREATE TABLE IF NOT EXISTS enterprise_attachments (
    id VARCHAR(90) NOT NULL PRIMARY KEY,
    workspace_id VARCHAR(90) NOT NULL,
    ticket_id VARCHAR(90) NOT NULL,
    mime VARCHAR(30) NOT NULL,
    filename VARCHAR(110) NOT NULL,
    byte_size INT UNSIGNED NOT NULL,
    payload MEDIUMBLOB NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY enterprise_attachment_workspace (workspace_id,ticket_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
