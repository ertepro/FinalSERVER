import request from 'supertest';
import { createApp } from '../src/app.js';
import { createUserWithCompany } from './helpers.js';
import '../tests/setup.js';

const { app } = createApp();

describe('Project module', () => {
  let token, companyId, clientId;

  beforeEach(async () => {
    ({ token, companyId } = await createUserWithCompany(app));

    // Create a client first
    const clientRes = await request(app)
      .post('/api/client')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Test Client', cif: 'B99887766', email: 'client@test.com' });
    clientId = clientRes.body.data.client._id;
  });

  const getProjectPayload = () => ({
    name: 'Renovation Project',
    projectCode: `CODE-${Date.now()}`,
    client: clientId,
    notes: 'Some notes',
  });

  describe('POST /api/project', () => {
    it('should create a project', async () => {
      const res = await request(app)
        .post('/api/project')
        .set('Authorization', `Bearer ${token}`)
        .send(getProjectPayload());

      expect(res.status).toBe(201);
      expect(res.body.data.project.name).toBe('Renovation Project');
    });

    it('should return 400 for missing name', async () => {
      const res = await request(app)
        .post('/api/project')
        .set('Authorization', `Bearer ${token}`)
        .send({ client: clientId, projectCode: 'CODE-001' });

      expect(res.status).toBe(400);
    });

    it('should return 404 for non-existent client', async () => {
      const res = await request(app)
        .post('/api/project')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Test', projectCode: 'CODE-X', client: '507f1f77bcf86cd799439011' });

      expect(res.status).toBe(404);
    });
  });

  describe('GET /api/project', () => {
    it('should list projects with pagination', async () => {
      await request(app).post('/api/project').set('Authorization', `Bearer ${token}`).send(getProjectPayload());

      const res = await request(app).get('/api/project').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.totalItems).toBe(1);
      expect(res.body.currentPage).toBe(1);
    });

    it('should filter by client', async () => {
      await request(app).post('/api/project').set('Authorization', `Bearer ${token}`).send(getProjectPayload());

      const res = await request(app).get(`/api/project?client=${clientId}`).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
    });
  });

  describe('GET /api/project/:id', () => {
    it('should get a specific project with populated client', async () => {
      const createRes = await request(app).post('/api/project').set('Authorization', `Bearer ${token}`).send(getProjectPayload());
      const projectId = createRes.body.data.project._id;

      const res = await request(app).get(`/api/project/${projectId}`).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.project.client).toBeDefined();
    });
  });

  describe('PUT /api/project/:id', () => {
    it('should update a project', async () => {
      const createRes = await request(app).post('/api/project').set('Authorization', `Bearer ${token}`).send(getProjectPayload());
      const projectId = createRes.body.data.project._id;

      const res = await request(app)
        .put(`/api/project/${projectId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Updated Project' });

      expect(res.status).toBe(200);
      expect(res.body.data.project.name).toBe('Updated Project');
    });
  });

  describe('DELETE /api/project/:id', () => {
    it('should soft-delete a project', async () => {
      const createRes = await request(app).post('/api/project').set('Authorization', `Bearer ${token}`).send(getProjectPayload());
      const projectId = createRes.body.data.project._id;

      const res = await request(app).delete(`/api/project/${projectId}?soft=true`).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
    });
  });

  describe('PATCH /api/project/:id/restore', () => {
    it('should restore an archived project', async () => {
      const createRes = await request(app).post('/api/project').set('Authorization', `Bearer ${token}`).send(getProjectPayload());
      const projectId = createRes.body.data.project._id;
      await request(app).delete(`/api/project/${projectId}?soft=true`).set('Authorization', `Bearer ${token}`);

      const res = await request(app).patch(`/api/project/${projectId}/restore`).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.project.deleted).toBe(false);
    });
  });
});
