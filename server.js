const express = require('express');
const crypto = require('crypto');
const app = express();
app.use(express.json());

// Change this to a long random string and keep it secret
const SHARED_SECRET = "pocketpt-secret-2026-emmarubybarcelona7/4/26";

// In-memory store for demo (use a database in production)
const tokens = new Map();

// Endpoint for BuildAI backend to request a token
app.post('/get-purchase-token', (req, res) => {
  const { secret, userId } = req.body;

  if (secret !== SHARED_SECRET) {
    console.log('Invalid secret');
    return res.status(401).json({ error: 'Unauthorized' });
  }

  if (!userId) {
    return res.status(400).json({ error: 'userId required' });
  }

  // Create a short-lived token (30 minutes)
  const token = crypto.randomBytes(32).toString('hex');
  tokens.set(token, { userId, expires: Date.now() + 30 * 60 * 1000 });

  console.log('Issued token for user:', userId);
  res.json({ token });
});

// Endpoint the native app calls after purchase
app.post('/verify-apple-purchase', (req, res) => {
  const { transactionId, productId, token } = req.body;

  console.log('Received purchase:', { transactionId, productId, token });

  if (!token || !tokens.has(token)) {
    console.log('Invalid or missing token');
    return res.json({ success: false, error: 'Invalid token' });
  }

  const tokenData = tokens.get(token);
  if (Date.now() > tokenData.expires) {
    tokens.delete(token);
    return res.json({ success: false, error: 'Token expired' });
  }

  const userId = tokenData.userId;
  console.log('Token valid for user:', userId);

  // TODO: Verify the transaction with Apple’s App Store Server API
  // Then unlock the membership for userId

  // For now, accept it
  tokens.delete(token); // one-time use
  res.json({ success: true, userId });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log('Server running on port ' + port));
