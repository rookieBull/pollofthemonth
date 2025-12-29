const axios = require('axios');

const RECAPTCHA_SECRET_KEY = process.env.RECAPTCHA_SECRET_KEY;
const RECAPTCHA_VERIFY_URL = 'https://www.google.com/recaptcha/api/siteverify';
const MINIMUM_SCORE = 0.3; // Block scores below 0.3

/**
 * Middleware to verify Google reCAPTCHA v3 token
 * Blocks requests with score below 0.3 (likely bots)
 */
async function verifyRecaptcha(req, res, next) {
  const recaptchaToken = req.body.recaptchaToken || req.headers['x-recaptcha-token'];

  if (!recaptchaToken) {
    return res.status(400).json({
      error: 'reCAPTCHA token is required',
      code: 'RECAPTCHA_MISSING'
    });
  }

  if (!RECAPTCHA_SECRET_KEY) {
    console.error('RECAPTCHA_SECRET_KEY is not configured');
    return res.status(500).json({ error: 'Server configuration error' });
  }

  try {
    // Verify token with Google
    const response = await axios.post(RECAPTCHA_VERIFY_URL, null, {
      params: {
        secret: RECAPTCHA_SECRET_KEY,
        response: recaptchaToken,
        remoteip: req.ip || req.connection.remoteAddress,
      },
    });

    const { success, score, action, 'error-codes': errorCodes } = response.data;

    // Log for monitoring
    console.log(`reCAPTCHA verification: success=${success}, score=${score}, action=${action}`);

    if (!success) {
      console.warn('reCAPTCHA verification failed:', errorCodes);
      return res.status(400).json({
        error: 'reCAPTCHA verification failed',
        code: 'RECAPTCHA_FAILED'
      });
    }

    // Check if score is above minimum threshold
    if (score < MINIMUM_SCORE) {
      console.warn(`Low reCAPTCHA score detected: ${score} (threshold: ${MINIMUM_SCORE})`);
      return res.status(403).json({
        error: 'Suspicious activity detected. Please try again.',
        code: 'RECAPTCHA_LOW_SCORE',
        score // Include score for debugging (remove in production if desired)
      });
    }

    // Verify action matches expected action (optional but recommended)
    if (action !== 'vote') {
      console.warn(`Unexpected reCAPTCHA action: ${action}`);
      return res.status(400).json({
        error: 'Invalid reCAPTCHA action',
        code: 'RECAPTCHA_INVALID_ACTION'
      });
    }

    // Store score in request for potential logging
    req.recaptchaScore = score;

    next();
  } catch (error) {
    console.error('Error verifying reCAPTCHA:', error.message);
    return res.status(500).json({
      error: 'Failed to verify reCAPTCHA',
      code: 'RECAPTCHA_VERIFICATION_ERROR'
    });
  }
}

module.exports = verifyRecaptcha;
