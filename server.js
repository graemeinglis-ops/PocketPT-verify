const express = require('express');
const crypto = require('crypto');
const app = express();
app.use(express.json());

const SHARED_SECRET = "pocketpt-secret-2026-emmarubybarcelona7/4/26";
const WEBHOOK_SECRET = "apple-membership-webhook-secret-2026"; // Match this in BuildAI
const WEBHOOK_URL = "https://www.buildai.space/api/apps/ATh4RDs6uf6Y2he8SVU6/functions/appleMembershipWebhook";

const tokens = new Map();

app.post('/get-purchase-token', (req, res) => {
  console.log('--- /get-purchase-token called ---');
  console.log('Body:', req.body);

  let { secret, userId } = req.body;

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

app.post('/verify-apple-purchase', async (req, res) => {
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

  // Call BuildAI webhook to unlock membership
  try {
    const webhookResponse = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Secret': WEBHOOK_SECRET
      },
      body: JSON.stringify({ userId, productId })
    });

    const webhookResult = await webhookResponse.json();
    console.log('Webhook response:', webhookResult);

    if (webhookResponse.ok && webhookResult.success) {
      tokens.delete(token);
      return res.json({ success: true, userId });
    } else {
      console.log('Webhook failed');
      return res.json({ success: false, error: 'Webhook failed' });
    }
  } catch (error) {
    console.log('Webhook error:', error);
    return res.json({ success: false, error: 'Webhook error' });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log('Server running on port ' + port));
