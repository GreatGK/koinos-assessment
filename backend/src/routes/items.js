/**
 * Items API routes
 * JSON file storage - would be a DB in production
 */

const express = require('express');
const fs = require('fs').promises;
const path = require('path');

const router = express.Router();
const DATA_PATH = path.join(__dirname, '../../../data/items.json');

// Async file ops to avoid blocking the event loop
async function readData() {
  const raw = await fs.readFile(DATA_PATH, 'utf-8');
  return JSON.parse(raw);
}

async function writeData(data) {
  await fs.writeFile(DATA_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

// GET /api/items - paginated list with optional search
router.get('/', async (req, res, next) => {
  try {
    const data = await readData();
    const { limit = 10, page = 1, q } = req.query;
    let results = data;

    // Search by name or category
    if (q) {
      const searchTerm = q.toLowerCase().trim();
      results = results.filter(item => 
        item.name.toLowerCase().includes(searchTerm) ||
        item.category.toLowerCase().includes(searchTerm)
      );
    }

    // Pagination
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.max(1, Math.min(100, parseInt(limit)));
    const startIndex = (pageNum - 1) * limitNum;
    const endIndex = startIndex + limitNum;

    const paginatedResults = results.slice(startIndex, endIndex);

    res.json({
      data: paginatedResults,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: results.length,
        totalPages: Math.ceil(results.length / limitNum),
        hasNext: endIndex < results.length,
        hasPrev: pageNum > 1
      }
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/items/:id - single item
router.get('/:id', async (req, res, next) => {
  try {
    const data = await readData();
    const item = data.find(i => i.id === parseInt(req.params.id));
    
    if (!item) {
      const err = new Error('Item not found');
      err.status = 404;
      throw err;
    }
    
    res.json(item);
  } catch (err) {
    next(err);
  }
});

// POST /api/items - create new item
router.post('/', async (req, res, next) => {
  try {
    const { name, category, price } = req.body;

    // Validation
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      const err = new Error('Invalid name: must be a non-empty string');
      err.status = 400;
      throw err;
    }

    if (!category || typeof category !== 'string' || category.trim().length === 0) {
      const err = new Error('Invalid category: must be a non-empty string');
      err.status = 400;
      throw err;
    }

    if (price === undefined || typeof price !== 'number' || price < 0) {
      const err = new Error('Invalid price: must be a non-negative number');
      err.status = 400;
      throw err;
    }

    const data = await readData();
    
    const item = {
      id: Date.now(),
      name: name.trim(),
      category: category.trim(),
      price
    };
    
    data.push(item);
    await writeData(data);
    
    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
});

module.exports = router;