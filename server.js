const express = require('express');
const { nanoid } = require('nanoid');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// In-memory storage for URLs (use database in production)
const urlDatabase = {};

// Middleware
app.use(express.json());
app.use(express.static('public')); // Serve static files from public directory

// Utility function to validate URL
function isValidUrl(string) {
  try {
    const url = new URL(string);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch (_) {
    return false;
  }
}

// Routes

// Serve the main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API endpoint to create short URL
app.post('/api/shorten', (req, res) => {
  const { longUrl } = req.body;

  // Validate input
  if (!longUrl) {
    return res.status(400).json({ error: 'URL is required' });
  }

  if (!isValidUrl(longUrl)) {
    return res.status(400).json({ error: 'Invalid URL format' });
  }

  // Generate unique short code
  const shortCode = nanoid(8); // 8 characters for good uniqueness
  
  // Store in database
  urlDatabase[shortCode] = {
    longUrl,
    createdAt: new Date(),
    clicks: 0
  };

  // Return the short URL
  const shortUrl = `${req.protocol}://${req.get('host')}/${shortCode}`;
  
  res.json({
    shortUrl,
    shortCode,
    longUrl
  });
});

// API endpoint to get URL stats (optional)
app.get('/api/stats/:shortCode', (req, res) => {
  const { shortCode } = req.params;
  const urlData = urlDatabase[shortCode];

  if (!urlData) {
    return res.status(404).json({ error: 'Short URL not found' });
  }

  res.json({
    shortCode,
    longUrl: urlData.longUrl,
    createdAt: urlData.createdAt,
    clicks: urlData.clicks
  });
});

// Redirect endpoint - handles short URL redirects
app.get('/:shortCode', (req, res) => {
  const { shortCode } = req.params;
  const urlData = urlDatabase[shortCode];

  if (!urlData) {
    return res.status(404).send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>URL Not Found</title>
        <style>
          body { font-family: Arial, sans-serif; text-align: center; margin-top: 100px; }
          .error { color: #dc3545; }
        </style>
      </head>
      <body>
        <h1 class="error">404 - Short URL Not Found</h1>
        <p>The short URL you're looking for doesn't exist.</p>
        <a href="/">Create a new short URL</a>
      </body>
      </html>
    `);
  }

  // Increment click counter
  urlData.clicks++;

  // Redirect to original URL
  res.redirect(urlData.longUrl);
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    totalUrls: Object.keys(urlDatabase).length,
    uptime: process.uptime()
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 URL Shortener running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
});