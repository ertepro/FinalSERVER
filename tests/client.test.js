import request from 'supertest';
import { createApp } from '../src/app.js';
import { createUserWithCompany } from './helpers.js';
import '../tests/setup.js';

const { app } = createApp();

describe('Client module', () => {
  let token, companyId;

  beforeEach(async () => {
    ({ token, companyId } = await createUserWithCompany(app));
  });

  const clientPayload = {
    name: 'Acme Corp',
    cif: 'B12345678',
    email: 'acme@example.com',
    phone: '612345678',
    address: { street: 'Calle Mayor', number: '1', postal: '28001', city: 'Madrid', province: 'Madrid' },
  };

  describe('POST /api/client', () => {
    it('should create a client', async () => {
      const res = await request(app)
        .post('/api/client')
        .set('Authorization', `Bearer ${token}`)
        .send(clientPayload);

      expect(res.status).toBe(201);
      expect(res.body.data.client.name).toBe('Acme Corp');
    });

    it('should return 400 for missing name', async () => {
      const res = await request(app)
        .post('/api/client')
        .set('Authorization', `Bearer ${token}`)
        .send({ cif: 'B12345678' });

      expect(res.status).toBe(400);
    });

    it('should return 409 for duplicate CIF in same company', async () => {
      await request(app).post('/api/client').set('Authorization', `Bearer ${token}`).send(clientPayload);
      const res = await request(app).post('/api/client').set('Authorization', `Bearer ${token}`).send(clientPayload);
      expect(res.status).toBe(409);
    });
  });

  describe('GET /api/client', () => {
    it('should list clients with pagination', async () => {
      await request(app).post('/api/client').set('Authorization', `Bearer ${token}`).send(clientPayload);
      const res = await request(app).get('/api/client').set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeInstanceOf(Array);
      expect(res.body.totalItems).toBe(1);
      expect(res.body.totalPages).toBeDefined();
      expect(res.body.currentPage).toBeDefined();
    });

    it('should filter by name', async () => {
      await request(app).post('/api/client').set('Authorization', `Bearer ${token}`).send(clientPayload);
      const res = await request(app).get('/api/client?name=Acme').set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
    });
  });

  describe('GET /api/client/:id', () => {
    it('should get a specific client', async () => {
      const createRes = await request(app).post('/api/client').set('Authorization', `Bearer ${token}`).send(clientPayload);
      const clientId = createRes.body.data.client._id;

      const res = await request(app).get(`/api/client/${clientId}`).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.client._id).toBe(clientId);
    });

    it('should return 404 for non-existent client', async () => {
      const res = await request(app).get('/api/client/507f1f77bcf86cd799439011').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(404);
    });
  });

  describe('PUT /api/client/:id', () => {
    it('should update a client', async () => {
      const createRes = await request(app).post('/api/client').set('Authorization', `Bearer ${token}`).send(clientPayload);
      const clientId = createRes.body.data.client._id;

      const res = await request(app)
        .put(`/api/client/${clientId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Updated Corp' });

      expect(res.status).toBe(200);
      expect(res.body.data.client.name).toBe('Updated Corp');
    });
  });

  describe('DELETE /api/client/:id', () => {
    it('should soft-delete a client', async () => {
      const createRes = await request(app).post('/api/client').set('Authorization', `Bearer ${token}`).send(clientPayload);
      const clientId = createRes.body.data.client._id;

      const res = await request(app).delete(`/api/client/${clientId}?soft=true`).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);

      // Should not appear in regular list
      const listRes = await request(app).get('/api/client').set('Authorization', `Bearer ${token}`);
      expect(listRes.body.totalItems).toBe(0);
    });
  });

  describe('GET /api/client/archived', () => {
    it('should list archived clients', async () => {
      const createRes = await request(app).post('/api/client').set('Authorization', `Bearer ${token}`).send(clientPayload);
      const clientId = createRes.body.data.client._id;
      await request(app).delete(`/api/client/${clientId}?soft=true`).set('Authorization', `Bearer ${token}`);

      const res = await request(app).get('/api/client/archived').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
    });
  });

  describe('PATCH /api/client/:id/restore', () => {
    it('should restore an archived client', async () => {
      const createRes = await request(app).post('/api/client').set('Authorization', `Bearer ${token}`).send(clientPayload);
      const clientId = createRes.body.data.client._id;
      await request(app).delete(`/api/client/${clientId}?soft=true`).set('Authorization', `Bearer ${token}`);

      const res = await request(app).patch(`/api/client/${clientId}/restore`).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.client.deleted).toBe(false);
    });
  });
});
