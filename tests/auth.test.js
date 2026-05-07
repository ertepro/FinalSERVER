import request from 'supertest';
import { createApp } from '../src/app.js';
import '../tests/setup.js';

const { app } = createApp();

describe('Auth — User module', () => {
  const baseUser = { name: 'Test User', email: 'test@example.com', password: 'password123' };

  describe('POST /api/user/register', () => {
    it('should register a new user and return a token', async () => {
      const res = await request(app).post('/api/user/register').send(baseUser);
      expect(res.status).toBe(201);
      expect(res.body.token).toBeDefined();
      expect(res.body.data.user.email).toBe(baseUser.email);
    });

    it('should return 400 for invalid email', async () => {
      const res = await request(app).post('/api/user/register').send({ ...baseUser, email: 'not-an-email' });
      expect(res.status).toBe(400);
    });

    it('should return 400 for short password', async () => {
      const res = await request(app).post('/api/user/register').send({ ...baseUser, password: '123' });
      expect(res.status).toBe(400);
    });

    it('should return 409 for duplicate email', async () => {
      await request(app).post('/api/user/register').send(baseUser);
      const res = await request(app).post('/api/user/register').send(baseUser);
      expect(res.status).toBe(409);
    });
  });

  describe('PUT /api/user/validation', () => {
    it('should return 400 for invalid code', async () => {
      await request(app).post('/api/user/register').send(baseUser);
      const res = await request(app).put('/api/user/validation').send({ email: baseUser.email, code: '000000' });
      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/user/login', () => {
    it('should return 403 for unvalidated email', async () => {
      await request(app).post('/api/user/register').send(baseUser);
      const res = await request(app).post('/api/user/login').send({ email: baseUser.email, password: baseUser.password });
      expect(res.status).toBe(403);
    });

    it('should return 401 for wrong password', async () => {
      await request(app).post('/api/user/register').send(baseUser);
      const res = await request(app).post('/api/user/login').send({ email: baseUser.email, password: 'wrongpassword' });
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/user (protected)', () => {
    it('should return 401 without token', async () => {
      const res = await request(app).get('/api/user');
      expect(res.status).toBe(401);
    });

    it('should return 401 with invalid token', async () => {
      const res = await request(app).get('/api/user').set('Authorization', 'Bearer invalid.token.here');
      expect(res.status).toBe(401);
    });
  });
});
