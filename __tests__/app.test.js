const request = require('supertest');
const app = require('../app');

describe('Token Analyzer API', () => {
  // Part 1 Tests
  describe('POST /api/tokens/analyze', () => {
    it('should return correct counts for valid text', async () => {
      const res = await request(app)
        .post('/api/tokens/analyze')
        .send({ text: 'Hello world!' });

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('characterCount', 12);
      expect(res.body).toHaveProperty('wordCount', 2);
      expect(res.body).toHaveProperty('tokenCount');
      expect(res.body.tokenCount).toBeGreaterThan(0);
      expect(res.body).toHaveProperty('encoding', 'o200k_base');
    });

    it('should reject empty text', async () => {
      const res = await request(app)
        .post('/api/tokens/analyze')
        .send({ text: '   ' });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toMatch(/empty/i);
    });

    it('should reject unsupported encoding', async () => {
      const res = await request(app)
        .post('/api/tokens/analyze')
        .send({ text: 'test', encoding: 'unknown_enc' });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toMatch(/Unsupported encoding/);
    });
  });

  // Part 2 Tests
  describe('POST /api/tokens/estimate-cost', () => {
    it('should calculate cost correctly', async () => {
      const res = await request(app)
        .post('/api/tokens/estimate-cost')
        .send({
          inputTokens: 2000,
          outputTokens: 500,
          inputPricePerMillion: 2,
          outputPricePerMillion: 8
        });

      expect(res.statusCode).toBe(200);
      // Expected: (2000/1e6)*2 + (500/1e6)*8 = 0.004 + 0.004 = 0.008
      expect(res.body.estimatedCost).toBeCloseTo(0.008);
    });

    it('should reject negative token counts', async () => {
      const res = await request(app)
        .post('/api/tokens/estimate-cost')
        .send({
          inputTokens: -100,
          outputTokens: 500,
          inputPricePerMillion: 2,
          outputPricePerMillion: 8
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toMatch(/negative/);
    });

    it('should reject negative prices', async () => {
      const res = await request(app)
        .post('/api/tokens/estimate-cost')
        .send({
          inputTokens: 100,
          outputTokens: 500,
          inputPricePerMillion: -2,
          outputPricePerMillion: 8
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.error).toMatch(/negative/);
    });
  });

  // Bonus Tests
  describe('POST /api/tokens/compare', () => {
    it('should report individual and total token counts', async () => {
      const res = await request(app)
        .post('/api/tokens/compare')
        .send({
          systemPrompt: 'You are helpful.',
          userMessage: 'Hi',
          conversationHistory: ''
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.individual).toHaveProperty('systemPrompt');
      expect(res.body.individual).toHaveProperty('userMessage');
      expect(res.body.individual).toHaveProperty('conversationHistory', 0);
      expect(res.body.totalEstimatedTokens).toBe(
        res.body.individual.systemPrompt + res.body.individual.userMessage
      );
      expect(res.body).toHaveProperty('note');
    });
  });
});