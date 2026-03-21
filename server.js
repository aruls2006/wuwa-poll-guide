const express = require('express');
const cors = require('cors');
const path = require('path');
const https = require('https');
const http = require('http');

const characterRoutes = require('./routes/characters');
const pollRoutes = require('./routes/polls');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// ── Image proxy for character portraits ──────────────────────────────────────
// Caches images in memory to avoid repeated fetches
const imageCache = new Map();
const { pool } = require('./db/pg-connection');

function fetchImage(url, res) {
  const client = url.startsWith('https') ? https : http;
  client.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (upstream) => {
    // Follow redirects
    if ([301, 302, 307, 308].includes(upstream.statusCode) && upstream.headers.location) {
      return fetchImage(upstream.headers.location, res);
    }
    if (upstream.statusCode !== 200) {
      return res.status(404).json({ error: 'Portrait not found' });
    }

    const chunks = [];
    upstream.on('data', chunk => chunks.push(chunk));
    upstream.on('end', () => {
      const buffer = Buffer.concat(chunks);
      const contentType = upstream.headers['content-type'] || 'image/png';

      res.set('Content-Type', contentType);
      res.set('Cache-Control', 'public, max-age=86400');
      res.send(buffer);

      // Cache the result
      imageCache.set(url, { data: buffer, type: contentType });
      setTimeout(() => imageCache.delete(url), 3600000);
    });
  }).on('error', () => {
    res.status(502).json({ error: 'Failed to fetch portrait' });
  });
}

app.get('/api/portrait/:id', async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: 'Invalid character ID' });

  try {
    const result = await pool.query("SELECT portrait_url FROM characters WHERE id = $1", [id]);
    if (result.rows.length === 0 || !result.rows[0].portrait_url) {
      return res.status(404).json({ error: 'Portrait not found' });
    }

    const url = result.rows[0].portrait_url;

    // Serve from cache
    if (imageCache.has(url)) {
      const cached = imageCache.get(url);
      res.set('Content-Type', cached.type);
      res.set('Cache-Control', 'public, max-age=86400');
      return res.send(cached.data);
    }

    fetchImage(url, res);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api/characters', characterRoutes);
app.use('/api/polls', pollRoutes);

// Fallback — serve index.html for unknown routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🌊 Wuthering Waves Guide running at http://localhost:${PORT}`);
});
