require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const chatRouter = require('./routes/chat');
const conversationsRouter = require('./routes/conversations');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3001;

// --- Middleware ---
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public'))); // Serve static files if any

// --- API Routes ---
app.use('/api/chat', chatRouter);
app.use('/api/conversations', conversationsRouter);

// --- Central Error Handler ---
// This must be the last middleware
app.use(errorHandler);

// --- Server Initialization ---
app.listen(PORT, () => {
  console.log(`Backend server is running on http://localhost:${PORT}`);
  if (!process.env.OPENROUTER_API_KEY) {
    console.warn('WARNING: OPENROUTER_API_KEY is not set. The chat API will not work.');
  }
});

// --- Graceful Shutdown ---
process.on('SIGINT', () => {
  console.log('\nServer is shutting down...');
  // Here you might close DB connections or other resources
  process.exit(0);
});
