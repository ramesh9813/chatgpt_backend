const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

// Define the path to the data directory and the database file
const DATA_DIR = path.resolve(__dirname, 'data');
const DB_PATH = path.resolve(DATA_DIR, 'app.sqlite');

// Ensure the data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize the database connection
const db = new Database(DB_PATH);

// Function to apply the schema to the database
function migrate() {
  try {
    const schema = fs.readFileSync(path.resolve(__dirname, 'schema.sql'), 'utf8');
    db.exec(schema);
    console.log('Database migration completed successfully.');
  } catch (error) {
    console.error('Error during database migration:', error);
    throw error; // Propagate the error to stop the application if migration fails
  }
}

// Run migration if the database is new
const isNewDB = !fs.existsSync(DB_PATH) || fs.statSync(DB_PATH).size === 0;
if (isNewDB) {
  console.log('New database detected, running migration...');
  migrate();
} else {
  // Verify that tables exist, otherwise migrate
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('conversations', 'messages')").all();
  if (tables.length < 2) {
    console.log('Tables are missing, running migration...');
    migrate();
  } else {
    console.log('Database already exists and tables are verified.');
  }
}

// --- CRUD Helper Functions ---

/**
 * Creates a new conversation.
 * @param {string} title - The title of the conversation.
 * @returns {{ id: number, title: string, created_at: string }} The new conversation.
 */
function createConversation(title) {
  const stmt = db.prepare('INSERT INTO conversations (title) VALUES (?)');
  const info = stmt.run(title);
  const newConversationId = info.lastInsertRowid;
  return getConversation(newConversationId);
}

/**
 * Retrieves a single conversation by its ID.
 * @param {number} id - The ID of the conversation.
 * @returns {{ id: number, title: string, created_at: string } | undefined} The conversation or undefined if not found.
 */
function getConversation(id) {
  return db.prepare('SELECT * FROM conversations WHERE id = ?').get(id);
}

/**
 * Lists all conversations, most recent first.
 * @returns {Array<{ id: number, title: string, created_at: string }>} A list of conversations.
 */
function listConversations() {
  return db.prepare('SELECT * FROM conversations ORDER BY created_at DESC').all();
}

/**
 * Adds a message to a conversation.
 * @param {number} conversationId - The ID of the conversation.
 * @param {'user' | 'assistant' | 'system'} role - The role of the message sender.
 * @param {string} content - The content of the message.
 * @returns {{ id: number }} The ID of the newly created message.
 */
function addMessage(conversationId, role, content) {
  const stmt = db.prepare('INSERT INTO messages (conversation_id, role, content) VALUES (?, ?, ?)');
  const info = stmt.run(conversationId, role, content);
  return { id: info.lastInsertRowid };
}

/**
 * Retrieves all messages for a given conversation.
 * @param {number} conversationId - The ID of the conversation.
 * @returns {Array<{ id: number, role: string, content: string, created_at: string }>} A list of messages.
 */
function getMessages(conversationId) {
  return db.prepare('SELECT id, role, content, created_at FROM messages WHERE conversation_id = ? ORDER BY created_at ASC').all(conversationId);
}

module.exports = {
  db,
  migrate,
  createConversation,
  getConversation,
  listConversations,
  addMessage,
  getMessages,
};
