const express = require('express');
const app = express();
app.use(express.json());

app.post('/verify-apple-purchase', async (req, res) => {
  const { transactionId, productId, userId } = req.body;
  console.log('Received purchase:', { transactionId, productId, userId });
  // TODO: Verify with Apple and unlock membership
  res.json({ success: true });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log('Server running on port ' + port));
