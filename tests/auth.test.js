import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import app from '../src/index.js';

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe('Auth routes', () => {
  it('should signup and return a token', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Alice', email: 'alice@example.com', password: 'password123' })
      .expect(201);
    expect(res.body.token).toBeDefined();
  });

  it('should not allow duplicate emails', async () => {
    await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Bob', email: 'bob@example.com', password: 'password123' })
      .expect(201);
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Bob2', email: 'bob@example.com', password: 'password123' })
      .expect(409);
    expect(res.body.message).toBeDefined();
  });

  it('should login and return a token', async () => {
    await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Carl', email: 'carl@example.com', password: 'password123' })
      .expect(201);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'carl@example.com', password: 'password123' })
      .expect(200);
    expect(res.body.token).toBeDefined();
  });

  it('should reject wrong password', async () => {
    await request(app)
      .post('/api/auth/signup')
      .send({ name: 'Dana', email: 'dana@example.com', password: 'password123' })
      .expect(201);
    await request(app)
      .post('/api/auth/login')
      .send({ email: 'dana@example.com', password: 'wrong' })
      .expect(401);
  });
});

