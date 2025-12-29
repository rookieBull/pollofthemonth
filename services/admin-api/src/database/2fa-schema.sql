-- Admin 2FA configuration table
CREATE TABLE IF NOT EXISTS admin_2fa (
    id SERIAL PRIMARY KEY,
    admin_identifier VARCHAR(255) UNIQUE NOT NULL DEFAULT 'admin',
    totp_secret VARCHAR(255) NOT NULL,
    is_enabled BOOLEAN DEFAULT true,
    backup_codes TEXT[],
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_admin_2fa_identifier ON admin_2fa(admin_identifier);
