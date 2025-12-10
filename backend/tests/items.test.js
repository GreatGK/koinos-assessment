const request = require('supertest');
const fs = require('fs').promises;
const path = require('path');
const app = require('../src/index');

// Path: backend/__tests__/ -> ../../data/ (goes to koinos-assessment/data/)
const DATA_PATH = path.join(__dirname, '../../data/items.json');
const BACKUP_PATH = path.join(__dirname, '../../data/items.backup.json');

describe('Items API Routes', () => {
  let originalData;

  // Backup original data before tests
  beforeAll(async () => {
    const raw = await fs.readFile(DATA_PATH, 'utf-8');
    originalData = raw;
    await fs.writeFile(BACKUP_PATH, raw);
  });

  // Restore original data after each test
  afterEach(async () => {
    await fs.writeFile(DATA_PATH, originalData);
  });

  // Clean up backup file
  afterAll(async () => {
    await fs.unlink(BACKUP_PATH);
  });

  describe('GET /api/items', () => {
    it('should return paginated items with default pagination', async () => {
      const response = await request(app)
        .get('/api/items')
        .expect(200)
        .expect('Content-Type', /json/);

      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('pagination');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.pagination).toMatchObject({
        page: 1,
        limit: 10,
        total: expect.any(Number),
        totalPages: expect.any(Number),
        hasNext: expect.any(Boolean),
        hasPrev: false
      });
    });

    it('should return paginated items with custom limit', async () => {
      const response = await request(app)
        .get('/api/items?limit=2')
        .expect(200);

      expect(response.body.data.length).toBeLessThanOrEqual(2);
      expect(response.body.pagination.limit).toBe(2);
    });

    it('should return second page of items', async () => {
      const response = await request(app)
        .get('/api/items?page=2&limit=2')
        .expect(200);

      expect(response.body.pagination.page).toBe(2);
      expect(response.body.pagination.hasPrev).toBe(true);
    });

    it('should filter items by search query', async () => {
      const response = await request(app)
        .get('/api/items?q=laptop')
        .expect(200);

      expect(response.body.data.length).toBeGreaterThan(0);
      response.body.data.forEach(item => {
        expect(
          item.name.toLowerCase().includes('laptop') ||
          item.category.toLowerCase().includes('laptop')
        ).toBe(true);
      });
    });

    it('should return empty data array when no items match search', async () => {
      const response = await request(app)
        .get('/api/items?q=nonexistentitem12345')
        .expect(200);

      expect(response.body.data).toEqual([]);
      expect(response.body.pagination.total).toBe(0);
    });

    it('should handle invalid page numbers gracefully', async () => {
      const response = await request(app)
        .get('/api/items?page=-1')
        .expect(200);

      expect(response.body.pagination.page).toBe(1);
    });

    it('should cap limit at maximum value', async () => {
      const response = await request(app)
        .get('/api/items?limit=1000')
        .expect(200);

      expect(response.body.pagination.limit).toBeLessThanOrEqual(100);
    });
  });

  describe('GET /api/items/:id', () => {
    it('should return a specific item by id', async () => {
      const response = await request(app)
        .get('/api/items/1')
        .expect(200)
        .expect('Content-Type', /json/);

      expect(response.body).toHaveProperty('id', 1);
      expect(response.body).toHaveProperty('name');
      expect(response.body).toHaveProperty('category');
      expect(response.body).toHaveProperty('price');
    });

    it('should return 404 for non-existent item', async () => {
      const response = await request(app)
        .get('/api/items/999999')
        .expect(404)
        .expect('Content-Type', /json/);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error.message).toContain('not found');
    });

    it('should handle invalid id format', async () => {
      const response = await request(app)
        .get('/api/items/abc')
        .expect(404);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('POST /api/items', () => {
    it('should create a new item with valid data', async () => {
      const newItem = {
        name: 'Test Product',
        category: 'Test Category',
        price: 99.99
      };

      const response = await request(app)
        .post('/api/items')
        .send(newItem)
        .expect(201)
        .expect('Content-Type', /json/);

      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe(newItem.name);
      expect(response.body.category).toBe(newItem.category);
      expect(response.body.price).toBe(newItem.price);

      // Verify item was actually saved
      const getResponse = await request(app)
        .get(`/api/items/${response.body.id}`)
        .expect(200);

      expect(getResponse.body.name).toBe(newItem.name);
    });

    it('should reject item without name', async () => {
      const invalidItem = {
        category: 'Test Category',
        price: 99.99
      };

      const response = await request(app)
        .post('/api/items')
        .send(invalidItem)
        .expect(400);

      expect(response.body.error.message).toContain('name');
    });

    it('should reject item with empty name', async () => {
      const invalidItem = {
        name: '   ',
        category: 'Test Category',
        price: 99.99
      };

      const response = await request(app)
        .post('/api/items')
        .send(invalidItem)
        .expect(400);

      expect(response.body.error.message).toContain('name');
    });

    it('should reject item without category', async () => {
      const invalidItem = {
        name: 'Test Product',
        price: 99.99
      };

      const response = await request(app)
        .post('/api/items')
        .send(invalidItem)
        .expect(400);

      expect(response.body.error.message).toContain('category');
    });

    it('should reject item without price', async () => {
      const invalidItem = {
        name: 'Test Product',
        category: 'Test Category'
      };

      const response = await request(app)
        .post('/api/items')
        .send(invalidItem)
        .expect(400);

      expect(response.body.error.message).toContain('price');
    });

    it('should reject item with negative price', async () => {
      const invalidItem = {
        name: 'Test Product',
        category: 'Test Category',
        price: -10
      };

      const response = await request(app)
        .post('/api/items')
        .send(invalidItem)
        .expect(400);

      expect(response.body.error.message).toContain('price');
    });

    it('should reject item with invalid price type', async () => {
      const invalidItem = {
        name: 'Test Product',
        category: 'Test Category',
        price: 'invalid'
      };

      const response = await request(app)
        .post('/api/items')
        .send(invalidItem)
        .expect(400);

      expect(response.body.error.message).toContain('price');
    });

    it('should trim whitespace from name and category', async () => {
      const newItem = {
        name: '  Test Product  ',
        category: '  Test Category  ',
        price: 99.99
      };

      const response = await request(app)
        .post('/api/items')
        .send(newItem)
        .expect(201);

      expect(response.body.name).toBe('Test Product');
      expect(response.body.category).toBe('Test Category');
    });
  });

  describe('Error Handling', () => {
    it('should return 404 for unknown routes', async () => {
      const response = await request(app)
        .get('/api/unknown')
        .expect(404);

      expect(response.body).toHaveProperty('error');
    });

    it('should handle malformed JSON gracefully', async () => {
      const response = await request(app)
        .post('/api/items')
        .set('Content-Type', 'application/json')
        .send('{ invalid json }')
        .expect(400);
    });
  });
});
