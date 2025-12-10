const request = require('supertest');
const app = require('../src/index');

describe('Stats API Routes', () => {
  describe('GET /api/stats', () => {
    it('should return statistics for items', async () => {
      const response = await request(app)
        .get('/api/stats')
        .expect(200)
        .expect('Content-Type', /json/);

      expect(response.body).toHaveProperty('total');
      expect(response.body).toHaveProperty('averagePrice');
      expect(response.body).toHaveProperty('minPrice');
      expect(response.body).toHaveProperty('maxPrice');
      expect(response.body).toHaveProperty('categories');
      expect(response.body).toHaveProperty('lastUpdated');
      expect(typeof response.body.total).toBe('number');
      expect(typeof response.body.averagePrice).toBe('number');
    });

    it('should return cached results on second request', async () => {
      // First request
      const response1 = await request(app)
        .get('/api/stats')
        .expect(200);

      // Second request should be cached
      const response2 = await request(app)
        .get('/api/stats')
        .expect(200);

      expect(response2.body.cached).toBe(true);
      expect(response2.body).toHaveProperty('cacheAgeMs');
    });

    it('should have correct statistics values', async () => {
      const response = await request(app)
        .get('/api/stats')
        .expect(200);

      expect(response.body.total).toBeGreaterThan(0);
      expect(response.body.averagePrice).toBeGreaterThan(0);
      expect(response.body.minPrice).toBeGreaterThan(0);
      expect(response.body.maxPrice).toBeGreaterThanOrEqual(response.body.minPrice);
    });
  });

  describe('POST /api/stats/invalidate', () => {
    it('should invalidate cache successfully', async () => {
      // Get stats to populate cache
      await request(app).get('/api/stats').expect(200);

      // Invalidate cache
      const response = await request(app)
        .post('/api/stats/invalidate')
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('invalidated');

      // Next request should not be cached
      const statsResponse = await request(app)
        .get('/api/stats')
        .expect(200);

      expect(statsResponse.body.cached).toBe(false);
    });
  });
});
