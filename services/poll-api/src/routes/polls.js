const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../database/db');
const verifyRecaptcha = require('../middleware/recaptcha');

const router = express.Router();

// GET /api/polls/current - Get the current active poll
router.get('/current', async (req, res) => {
  try {
    const pollResult = await db.query(
      `SELECT p.*, json_agg(json_build_object('id', po.id, 'text', po.option_text, 'votes', po.vote_count)) as options
       FROM polls p
       LEFT JOIN poll_options po ON p.id = po.poll_id
       WHERE p.status = 'active' AND p.start_date <= NOW() AND p.end_date >= NOW()
       GROUP BY p.id
       ORDER BY p.start_date DESC
       LIMIT 1`
    );

    if (pollResult.rows.length === 0) {
      return res.status(404).json({ error: 'No active poll found' });
    }

    res.json(pollResult.rows[0]);
  } catch (error) {
    console.error('Error fetching current poll:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/polls/history - Get all past polls with results
router.get('/history', async (req, res) => {
  try {
    const pollsResult = await db.query(
      `SELECT p.*, json_agg(json_build_object('id', po.id, 'text', po.option_text, 'votes', po.vote_count) ORDER BY po.vote_count DESC) as options
       FROM polls p
       LEFT JOIN poll_options po ON p.id = po.poll_id
       WHERE p.status = 'closed' OR p.end_date < NOW()
       GROUP BY p.id
       ORDER BY p.end_date DESC`
    );

    res.json(pollsResult.rows);
  } catch (error) {
    console.error('Error fetching poll history:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/polls/vote - Submit a vote (with reCAPTCHA protection)
router.post('/vote', verifyRecaptcha, [
  body('pollId').isInt(),
  body('optionId').isInt(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { pollId, optionId } = req.body;
  const voterIp = req.ip || req.connection.remoteAddress;
  const voterFingerprint = req.headers['x-fingerprint'] || 'unknown';

  try {
    // Check if poll is active
    const pollCheck = await db.query(
      'SELECT id FROM polls WHERE id = $1 AND status = $2 AND start_date <= NOW() AND end_date >= NOW()',
      [pollId, 'active']
    );

    if (pollCheck.rows.length === 0) {
      return res.status(400).json({ error: 'Poll is not active' });
    }

    // Check if user already voted
    const voteCheck = await db.query(
      'SELECT id FROM votes WHERE poll_id = $1 AND (voter_ip = $2 OR voter_fingerprint = $3)',
      [pollId, voterIp, voterFingerprint]
    );

    if (voteCheck.rows.length > 0) {
      return res.status(400).json({ error: 'You have already voted on this poll' });
    }

    // Record the vote
    await db.query('BEGIN');

    await db.query(
      'INSERT INTO votes (poll_id, option_id, voter_ip, voter_fingerprint) VALUES ($1, $2, $3, $4)',
      [pollId, optionId, voterIp, voterFingerprint]
    );

    await db.query(
      'UPDATE poll_options SET vote_count = vote_count + 1 WHERE id = $1',
      [optionId]
    );

    await db.query('COMMIT');

    res.json({ success: true, message: 'Vote recorded successfully' });
  } catch (error) {
    await db.query('ROLLBACK');
    console.error('Error recording vote:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
