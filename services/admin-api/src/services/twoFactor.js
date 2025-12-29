const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const crypto = require('crypto');
const db = require('../database/db');

// Generate backup codes
function generateBackupCodes(count = 10) {
  const codes = [];
  for (let i = 0; i < count; i++) {
    codes.push(crypto.randomBytes(4).toString('hex').toUpperCase());
  }
  return codes;
}

// Setup 2FA for admin (first time)
async function setup2FA() {
  // Generate secret
  const secret = speakeasy.generateSecret({
    name: 'Poll of the Month (Admin)',
    issuer: 'pollofthemonth.com',
  });

  // Generate backup codes
  const backupCodes = generateBackupCodes();

  // Generate QR code
  const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

  return {
    secret: secret.base32,
    qrCode: qrCodeUrl,
    backupCodes,
    otpauthUrl: secret.otpauth_url,
  };
}

// Save 2FA configuration to database
async function save2FAConfig(secret, backupCodes) {
  const result = await db.query(
    `INSERT INTO admin_2fa (admin_identifier, totp_secret, backup_codes, is_enabled)
     VALUES ($1, $2, $3, true)
     ON CONFLICT (admin_identifier)
     DO UPDATE SET totp_secret = $2, backup_codes = $3, is_enabled = true, updated_at = CURRENT_TIMESTAMP
     RETURNING id`,
    ['admin', secret, backupCodes]
  );
  return result.rows[0];
}

// Get 2FA configuration from database
async function get2FAConfig() {
  const result = await db.query(
    'SELECT * FROM admin_2fa WHERE admin_identifier = $1',
    ['admin']
  );
  return result.rows[0];
}

// Verify 2FA token
async function verify2FAToken(token) {
  const config = await get2FAConfig();

  if (!config || !config.is_enabled) {
    throw new Error('2FA not configured');
  }

  // Check if it's a backup code
  if (config.backup_codes && config.backup_codes.includes(token.toUpperCase())) {
    // Remove used backup code
    const updatedCodes = config.backup_codes.filter(code => code !== token.toUpperCase());
    await db.query(
      'UPDATE admin_2fa SET backup_codes = $1 WHERE admin_identifier = $2',
      [updatedCodes, 'admin']
    );
    return { valid: true, usedBackupCode: true };
  }

  // Verify TOTP token
  const verified = speakeasy.totp.verify({
    secret: config.totp_secret,
    encoding: 'base32',
    token: token,
    window: 2, // Allow 2 time steps before/after for clock drift
  });

  return { valid: verified, usedBackupCode: false };
}

// Check if 2FA is set up
async function is2FASetup() {
  const config = await get2FAConfig();
  return !!(config && config.is_enabled);
}

// Disable 2FA
async function disable2FA() {
  await db.query(
    'UPDATE admin_2fa SET is_enabled = false WHERE admin_identifier = $1',
    ['admin']
  );
}

// Initialize 2FA table
async function init2FADatabase() {
  const fs = require('fs');
  const path = require('path');

  try {
    const schemaPath = path.join(__dirname, '../database/2fa-schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    await db.query(schema);
    console.log('✓ 2FA database schema initialized');
  } catch (error) {
    console.error('Error initializing 2FA schema:', error);
  }
}

module.exports = {
  setup2FA,
  save2FAConfig,
  get2FAConfig,
  verify2FAToken,
  is2FASetup,
  disable2FA,
  init2FADatabase,
};
