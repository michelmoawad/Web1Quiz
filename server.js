const express = require('express');
const path = require('path');

// Initialize SQLite database and seed tables on startup
require('./db');

const authRoutes = require('./routes/authRoutes');
const workshopRoutes = require('./routes/workshopRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Parse JSON request bodies
app.use(express.json());

// Serve static frontend pages and assets from public/
app.use(express.static(path.join(__dirname, 'public')));

// Mount API routes
app.use('/api', authRoutes);
app.use('/api', workshopRoutes);

// Handle malformed JSON payloads cleanly
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON request body' });
  }
  return next(err);
});

app.listen(PORT, () => {
  console.log(`Campus Workshop Bookings server running at http://localhost:${PORT}`);
});
