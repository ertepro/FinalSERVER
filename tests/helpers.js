import request from 'supertest';
import jwt from 'jsonwebtoken';
import { User } from '../src/models/User.js';
import { Company } from '../src/models/Company.js';
import { config } from '../src/config/index.js';

export const createValidatedUser = async (app, overrides = {}) => {
  const userData = {
    name: overrides.name || 'Test User',
    email: overrides.email || `user_${Date.now()}@example.com`,
    password: overrides.password || 'password123',
  };

  const res = await request(app).post('/api/user/register').send(userData);
  const userId = res.body.data.user._id;

  // Manually validate the user
  await User.findByIdAndUpdate(userId, { validated: true });

  // Login
  const loginRes = await request(app).post('/api/user/login').send({
    email: userData.email,
    password: userData.password,
  });

  return { token: loginRes.body.token, userId, email: userData.email };
};

export const createUserWithCompany = async (app, overrides = {}) => {
  const { token, userId, email } = await createValidatedUser(app, overrides);

  // Create company
  const companyRes = await request(app)
    .patch('/api/user/company')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Test Company S.L.', cif: `CIF${Date.now()}` });

  const companyId = companyRes.body.data.company._id;

  return { token, userId, companyId, email };
};
