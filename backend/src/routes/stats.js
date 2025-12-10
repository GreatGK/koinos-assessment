/**
 * Stats API - cached aggregate statistics
 * File watcher invalidates cache when data changes
 */

const express = require('express');
const fs = require('fs');
const fsPromises = require('fs').promises;
const path = require('path');
const { mean } = require('../utils/stats');

const router = express.Router();
const DATA_PATH = path.join(__dirname, '../../../data/items.json');

// Cache
let statsCache = null;
let cacheTimestamp = null;

function calculateStats(items) {
  if (!items || items.length === 0) {
    return {
      total: 0,
      averagePrice: 0,
      minPrice: 0,
      maxPrice: 0,
      categories: {}
    };
  }

  const prices = items.map(item => item.price);
  
  const categories = {};
  items.forEach(item => {
    categories[item.category] = (categories[item.category] || 0) + 1;
  });

  return {
    total: items.length,
    averagePrice: mean(prices),
    minPrice: Math.min(...prices),
    maxPrice: Math.max(...prices),
    categories,
    lastUpdated: new Date().toISOString()
  };
}

// File watcher for cache invalidation
let watcher = null;
function setupFileWatcher() {
  if (watcher) return;

  watcher = fs.watch(DATA_PATH, (eventType) => {
    if (eventType === 'change') {
      console.log('Data file changed, invalidating stats cache');
      statsCache = null;
      cacheTimestamp = null;
    }
  });

  watcher.on('error', (error) => {
    console.error('File watcher error:', error);
    watcher = null;
  });
}

// Skip watcher in tests to prevent Jest from hanging
if (process.env.NODE_ENV !== 'test') {
  setupFileWatcher();
}

// GET /api/stats
router.get('/', async (req, res, next) => {
  try {
    if (statsCache && cacheTimestamp) {
      const cacheAge = Date.now() - cacheTimestamp;
      return res.json({
        ...statsCache,
        cached: true,
        cacheAgeMs: cacheAge
      });
    }

    const raw = await fsPromises.readFile(DATA_PATH, 'utf-8');
    const items = JSON.parse(raw);
    
    statsCache = calculateStats(items);
    cacheTimestamp = Date.now();

    res.json({
      ...statsCache,
      cached: false
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/stats/invalidate
 * 
 * Manually invalidates the stats cache.
 * Useful for testing or when you need to force a refresh.
 */
router.post('/invalidate', (req, res) => {
  statsCache = null;
  cacheTimestamp = null;
  res.json({ message: 'Cache invalidated successfully' });
});

// Cleanup: close watcher on process termination
process.on('SIGTERM', () => {
  if (watcher) {
    watcher.close();
  }
});

module.exports = router;