const express = require('express');
const router = express.Router();
const {
  createConversation,
  listConversations,
  getMessages,
  getConversation,
} = require('../db');

// POST /api/conversations - Create a new conversation
router.post('/', (req, res, next) => {
  try {
    const { title } = req.body;
    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }
    const newConversation = createConversation(title);
    res.status(201).json(newConversation);
  } catch (error) {
    next(error);
  }
});

// GET /api/conversations - List all conversations
router.get('/', (req, res, next) => {
  try {
    const conversations = listConversations();
    res.json(conversations);
  } catch (error) {
    next(error);
  }
});

// GET /api/conversations/:id - Get a single conversation by ID
router.get('/:id', (req, res, next) => {
  try {
    const conversation = getConversation(parseInt(req.params.id, 10));
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    res.json(conversation);
  } catch (error) {
    next(error);
  }
});

// GET /api/conversations/:id/messages - Get all messages for a conversation
router.get('/:id/messages', (req, res, next) => {
  try {
    const conversationId = parseInt(req.params.id, 10);
    const conversation = getConversation(conversationId);
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    const messages = getMessages(conversationId);
    res.json(messages);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
