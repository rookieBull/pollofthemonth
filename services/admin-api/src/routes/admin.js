const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../database/db');
const { checkAdminSecret, generateToken } = require('../middleware/auth');
const twoFactor = require('../services/twoFactor');

const router = express.Router();

// POST /api/admin/login - Admin login (Step 1: Password)
router.post('/login', checkAdminSecret, async (req, res) => {
  try {
    // Check if 2FA is setup
    const is2FAEnabled = await twoFactor.is2FASetup();

    if (!is2FAEnabled) {
      // If 2FA not setup, return setup required
      return res.json({
        requires2FASetup: true,
        message: '2FA setup required'
      });
    }

    // If 2FA is enabled, require 2FA token
    return res.json({
      requires2FA: true,
      message: 'Please provide 2FA code'
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// POST /api/admin/verify-2fa - Verify 2FA code and complete login
router.post('/verify-2fa', checkAdminSecret, [
  body('token').notEmpty().trim(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { token } = req.body;

  try {
    const verification = await twoFactor.verify2FAToken(token);

    if (!verification.valid) {
      return res.status(401).json({ error: 'Invalid 2FA code' });
    }

    // Generate JWT token
    const jwtToken = generateToken({ role: 'admin' });

    res.json({
      token: jwtToken,
      message: 'Login successful',
      usedBackupCode: verification.usedBackupCode
    });
  } catch (error) {
    console.error('2FA verification error:', error);
    res.status(500).json({ error: error.message || '2FA verification failed' });
  }
});

// POST /api/admin/setup-2fa - Setup 2FA (first time)
router.post('/setup-2fa', checkAdminSecret, async (req, res) => {
  try {
    const setup = await twoFactor.setup2FA();
    res.json({
      qrCode: setup.qrCode,
      secret: setup.secret,
      backupCodes: setup.backupCodes,
    });
  } catch (error) {
    console.error('2FA setup error:', error);
    res.status(500).json({ error: '2FA setup failed' });
  }
});

// POST /api/admin/confirm-2fa-setup - Confirm 2FA setup with first token
router.post('/confirm-2fa-setup', checkAdminSecret, [
  body('token').notEmpty().trim(),
  body('secret').notEmpty().trim(),
  body('backupCodes').isArray(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { token, secret, backupCodes } = req.body;

  try {
    // Verify the token before saving
    const verified = require('speakeasy').totp.verify({
      secret: secret,
      encoding: 'base32',
      token: token,
      window: 2,
    });

    if (!verified) {
      return res.status(401).json({ error: 'Invalid verification code' });
    }

    // Save 2FA configuration
    await twoFactor.save2FAConfig(secret, backupCodes);

    // Generate JWT token
    const jwtToken = generateToken({ role: 'admin' });

    res.json({
      token: jwtToken,
      message: '2FA setup successful'
    });
  } catch (error) {
    console.error('2FA confirmation error:', error);
    res.status(500).json({ error: '2FA confirmation failed' });
  }
});

// POST /api/admin/polls - Create a new poll
router.post('/polls', checkAdminSecret, [
  body('question').notEmpty().trim(),
  body('description').optional().trim(),
  body('options').isArray({ min: 2 }),
  body('startDate').isISO8601(),
  body('endDate').isISO8601(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { question, description, options, startDate, endDate } = req.body;

  try {
    await db.query('BEGIN');

    // Create the poll
    const pollResult = await db.query(
      `INSERT INTO polls (question, description, start_date, end_date, status)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [question, description || null, startDate, endDate, 'active']
    );

    const pollId = pollResult.rows[0].id;

    // Add poll options
    for (const option of options) {
      await db.query(
        'INSERT INTO poll_options (poll_id, option_text) VALUES ($1, $2)',
        [pollId, option]
      );
    }

    await db.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Poll created successfully',
      pollId,
    });
  } catch (error) {
    await db.query('ROLLBACK');
    console.error('Error creating poll:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/admin/polls/:id - Update a poll
router.put('/polls/:id', checkAdminSecret, [
  body('question').optional().notEmpty().trim(),
  body('description').optional().trim(),
  body('status').optional().isIn(['active', 'closed', 'archived']),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { question, description, status } = req.body;

  try {
    const updates = [];
    const values = [];
    let paramCount = 1;

    if (question) {
      updates.push(`question = $${paramCount++}`);
      values.push(question);
    }
    if (description !== undefined) {
      updates.push(`description = $${paramCount++}`);
      values.push(description);
    }
    if (status) {
      updates.push(`status = $${paramCount++}`);
      values.push(status);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const result = await db.query(
      `UPDATE polls SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Poll not found' });
    }

    res.json({
      success: true,
      message: 'Poll updated successfully',
      poll: result.rows[0],
    });
  } catch (error) {
    console.error('Error updating poll:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/admin/polls/:id - Delete a poll
router.delete('/polls/:id', checkAdminSecret, async (req, res) => {
  const { id } = req.params;

  try {
    const result = await db.query('DELETE FROM polls WHERE id = $1 RETURNING id', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Poll not found' });
    }

    res.json({
      success: true,
      message: 'Poll deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting poll:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/admin/polls - Get all polls (including drafts)
router.get('/polls', checkAdminSecret, async (req, res) => {
  try {
    const pollsResult = await db.query(
      `SELECT p.*,
              json_agg(json_build_object('id', po.id, 'text', po.option_text, 'votes', po.vote_count)) as options
       FROM polls p
       LEFT JOIN poll_options po ON p.id = po.poll_id
       GROUP BY p.id
       ORDER BY p.created_at DESC`
    );

    res.json(pollsResult.rows);
  } catch (error) {
    console.error('Error fetching polls:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
