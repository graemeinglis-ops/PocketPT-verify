const express = require('express');
const crypto = require('crypto');
const app = express();
app.use(express.json());

const SHARED_SECRET = "pocketpt-secret-2026-emmarubybarcelona7/4/26";

const tokens = new Map();

app.post('/get-purchase-token', (req, res) => {
  console.log('--- /get-purchase-token called ---');
  console.log('Body:', req.body);

  let { secret, userId } = req.body;

  // Strip surrounding quotes if present
  if (typeof secret === 'string') {
    secret = secret.replace(/^"|"$/g, '');
  }

  console.log('Cleaned secret:', secret);

  if (secret !== SHARED_SECRET) {
    console.log('SECRET MISMATCH');
    console.log('Received secret:', secret);
    console.log('Expected secret:', SHARED_SECRET);
    return res.status(401).json({ error: 'Unauthorized' });
  }

  if (!userId) {
    console.log('Missing userId');
    return res.status(400).json({ error: 'userId required' });
  }

  const token = crypto.randomUUID();
  tokens.set(token, { userId, expires: Date.now() + 30 * 60 * 1000 });

  console.log('Issued token for user:', userId);
  console.log('Token:', token);
  res.json({ token });
});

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

  tokens.delete(token);
  res.json({ success: true, userId });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log('Server running on port ' + port));
