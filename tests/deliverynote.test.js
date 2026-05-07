import request from 'supertest';
import { createApp } from '../src/app.js';
import { createUserWithCompany } from './helpers.js';
import '../tests/setup.js';

const { app } = createApp();

describe('DeliveryNote module', () => {
  let token, companyId, clientId, projectId;

  beforeEach(async () => {
    ({ token, companyId } = await createUserWithCompany(app));

    const clientRes = await request(app)
      .post('/api/client')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'DN Client', cif: `CIF${Date.now()}`, email: 'dnclient@test.com' });
    clientId = clientRes.body.data.client._id;

    const projectRes = await request(app)
      .post('/api/project')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'DN Project', projectCode: `PC-${Date.now()}`, client: clientId });
    projectId = projectRes.body.data.project._id;
  });

  const hoursNote = () => ({
    project: projectId,
    client: clientId,
    format: 'hours',
    description: 'Electrical work',
    workDate: '2024-06-15',
    hours: 8,
    workers: [{ name: 'Juan', hours: 8 }],
  });

  const materialNote = () => ({
    project: projectId,
    client: clientId,
    format: 'material',
    description: 'Concrete delivery',
    workDate: '2024-06-15',
    material: 'Concrete',
    quantity: 5,
    unit: 'm3',
  });

  describe('POST /api/deliverynote', () => {
    it('should create a hours delivery note', async () => {
      const res = await request(app)
        .post('/api/deliverynote')
        .set('Authorization', `Bearer ${token}`)
        .send(hoursNote());

      expect(res.status).toBe(201);
      expect(res.body.data.note.format).toBe('hours');
    });

    it('should create a material delivery note', async () => {
      const res = await request(app)
        .post('/api/deliverynote')
        .set('Authorization', `Bearer ${token}`)
        .send(materialNote());

      expect(res.status).toBe(201);
      expect(res.body.data.note.format).toBe('material');
    });

    it('should return 400 for invalid format', async () => {
      const res = await request(app)
        .post('/api/deliverynote')
        .set('Authorization', `Bearer ${token}`)
        .send({ ...hoursNote(), format: 'invalid' });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/deliverynote', () => {
    it('should list delivery notes with pagination', async () => {
      await request(app).post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send(hoursNote());

      const res = await request(app).get('/api/deliverynote').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.totalItems).toBe(1);
    });

    it('should filter by format', async () => {
      await request(app).post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send(hoursNote());
      await request(app).post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send(materialNote());

      const res = await request(app).get('/api/deliverynote?format=hours').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.every((n) => n.format === 'hours')).toBe(true);
    });
  });

  describe('GET /api/deliverynote/:id', () => {
    it('should get a specific delivery note with populated fields', async () => {
      const createRes = await request(app).post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send(hoursNote());
      const noteId = createRes.body.data.note._id;

      const res = await request(app).get(`/api/deliverynote/${noteId}`).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.note.client).toBeDefined();
      expect(res.body.data.note.project).toBeDefined();
    });
  });

  describe('PATCH /api/deliverynote/:id/sign', () => {
    it('should sign a delivery note', async () => {
      const createRes = await request(app).post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send(hoursNote());
      const noteId = createRes.body.data.note._id;

      const res = await request(app)
        .patch(`/api/deliverynote/${noteId}/sign`)
        .set('Authorization', `Bearer ${token}`)
        .send({ signatureData: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' });

      expect(res.status).toBe(200);
      expect(res.body.data.note.signed).toBe(true);
      expect(res.body.data.note.signedAt).toBeDefined();
    });

    it('should not allow signing an already signed note', async () => {
      const createRes = await request(app).post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send(hoursNote());
      const noteId = createRes.body.data.note._id;
      const signPayload = { signatureData: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' };

      await request(app).patch(`/api/deliverynote/${noteId}/sign`).set('Authorization', `Bearer ${token}`).send(signPayload);
      const res = await request(app).patch(`/api/deliverynote/${noteId}/sign`).set('Authorization', `Bearer ${token}`).send(signPayload);

      expect(res.status).toBe(400);
    });
  });

  describe('DELETE /api/deliverynote/:id', () => {
    it('should delete an unsigned delivery note', async () => {
      const createRes = await request(app).post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send(hoursNote());
      const noteId = createRes.body.data.note._id;

      const res = await request(app).delete(`/api/deliverynote/${noteId}`).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
    });

    it('should not delete a signed delivery note', async () => {
      const createRes = await request(app).post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send(hoursNote());
      const noteId = createRes.body.data.note._id;

      await request(app)
        .patch(`/api/deliverynote/${noteId}/sign`)
        .set('Authorization', `Bearer ${token}`)
        .send({ signatureData: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' });

      const res = await request(app).delete(`/api/deliverynote/${noteId}`).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/deliverynote/pdf/:id', () => {
    it('should return a PDF stream', async () => {
      const createRes = await request(app).post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send(hoursNote());
      const noteId = createRes.body.data.note._id;

      const res = await request(app).get(`/api/deliverynote/pdf/${noteId}`).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('application/pdf');
    });
  });
});
