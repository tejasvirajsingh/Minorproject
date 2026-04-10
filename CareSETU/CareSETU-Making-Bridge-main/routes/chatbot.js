const express = require('express');
const router = express.Router();
const chatbotEngine = require('../chatbot/engine');

// POST /api/chatbot/message
router.post('/message', (req, res) => {
  const { sessionId, message } = req.body;
  if (!sessionId || !message) {
    return res.status(400).json({ error: 'sessionId and message are required' });
  }
  const response = chatbotEngine.processMessage(sessionId, message);
  res.json(response);
});

// POST /api/chatbot/reset
router.post('/reset', (req, res) => {
  const { sessionId } = req.body;
  if (sessionId) chatbotEngine.clearSession(sessionId);
  res.json({ success: true, message: 'Chat session reset' });
});

module.exports = router;
