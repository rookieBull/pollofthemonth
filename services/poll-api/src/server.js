require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./database/db');
const pollRoutes = require('./routes/polls');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Trust proxy to get correct IP addresses
app.set('trust proxy', true);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'poll-api' });
});

// API routes
app.use('/api/polls', pollRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Initialize database and start server
async function startServer() {
  try {
    await db.initDatabase();

    app.listen(PORT, () => {
      console.log(`🚀 Poll API service running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
