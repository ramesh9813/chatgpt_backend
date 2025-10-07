const express = require('express');
const fetch = require('node-fetch');
const router = express.Router();
const {
  addMessage,
  createConversation,
  getMessages,
} = require('../db');

// OpenRouter API configuration
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

// POST /api/chat - Handle non-streaming chat messages
router.post('/', async (req, res, next) => {
  let { conversationId, message, model = 'openrouter/auto' } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  try {
    if (!conversationId) {
      const newConversation = createConversation(message.substring(0, 40));
      conversationId = newConversation.id;
    }

    addMessage(conversationId, 'user', message);

    const messageHistory = [
      { role: 'system', content: 'You are a helpful assistant for a ChatGPT-style app.' },
      ...getMessages(conversationId).map(m => ({ role: m.role, content: m.content })),
    ];

    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: messageHistory,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`API request failed with status ${response.status}: ${errorBody}`);
    }

    const data = await response.json();
    const assistantMessage = data.choices[0]?.message?.content;

    if (!assistantMessage) {
      throw new Error('No assistant message received from API');
    }

    const { id: messageId } = addMessage(conversationId, 'assistant', assistantMessage);

    res.json({
      conversationId,
      assistant: assistantMessage,
      messageId,
    });

  } catch (error) {
    next(error);
  }
});

// GET /api/chat/stream - Handle streaming chat messages
router.post('/stream', async (req, res, next) => {
  let { conversationId, message, model = 'openrouter/auto' } = req.body;

  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  try {
    if (!conversationId) {
      const newConversation = createConversation(message.substring(0, 40));
      conversationId = newConversation.id;
      res.write(`event: conversationId\ndata: ${JSON.stringify({ conversationId })}\n\n`);
    }

    addMessage(conversationId, 'user', message);

    const messageHistory = [
      { role: 'system', content: 'You are a helpful assistant for a ChatGPT-style app.' },
      ...getMessages(conversationId).map(m => ({ role: m.role, content: m.content })),
    ];

    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: messageHistory,
        stream: true,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`API request failed with status ${response.status}: ${errorBody}`);
    }

    let fullAssistantMessage = '';
    for await (const chunk of response.body) {
      const lines = chunk.toString().split('\n');
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.substring(6);
          if (data.trim() === '[DONE]') {
            addMessage(conversationId, 'assistant', fullAssistantMessage);
            res.write('event: end\ndata: {}\n\n');
            res.end();
            return;
          }
          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices[0]?.delta?.content;
            if (content) {
              fullAssistantMessage += content;
              res.write(`data: ${JSON.stringify({ content })}\n\n`);
            }
          } catch (e) {
            // Ignore parsing errors for non-JSON data in the stream
          }
        }
      }
    }
  } catch (error) {
    console.error('Error in /api/chat/stream:', error);
    res.write(`event: error\ndata: ${JSON.stringify({ error: error.message })}\n\n`);
    res.end();
  }
});

module.exports = router;