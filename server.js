/* DeadRoad — Static file server for deployment.
   Serves the game (HTML/JS/CSS/Three.js) and falls back to index.html
   for any route so the game loads immediately on any URL. */
'use strict';

const express = require('express');
const compression = require('compression');
const helmet = require('helmet');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(compression());

// Serve static game assets with long cache
app.use(express.static(path.join(__dirname), {
  maxAge: '1d',
  extensions: ['html']
}));

// Fallback to index.html for every route (SPA / game always loads)
app.get('*', function(req, res) {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, function() {
  console.log('[DeadRoad] Server running at http://localhost:' + PORT);
});
