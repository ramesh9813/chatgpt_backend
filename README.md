# Backend

This directory contains the Node.js backend for the ChatGPT Clone application.

## Tech Stack

*   Express.js
*   better-sqlite3
*   OpenRouter API

## Setup and Running

1.  Install dependencies: `npm install`
2.  Create a `.env` file with your `OPENROUTER_API_KEY`.
3.  Initialize the database: `npm run db:migrate`
4.  Start the development server: `npm run dev`

The server will run on `http://localhost:3001` by default.
