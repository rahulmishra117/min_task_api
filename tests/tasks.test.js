import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import app from '../src/index.js';

let mongod;
let token;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

beforeEach(async () => {
  // signup a user and store token
  const res = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'Eva', email: `eva_${Date.now()}@example.com`, password: 'password123' })
    .expect(201);
  token = res.body.token;
});

describe('Tasks routes', () => {
  it('creates a task and returns it', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Test Task', description: 'desc' })
      .expect(201);
    expect(res.body.title).toBe('Test Task');
  });

  it('lists tasks with cache on second call', async () => {
    await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'A' })
      .expect(201);

    const first = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(Array.isArray(first.body)).toBe(true);

    const second = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(second.body.length).toBe(first.body.length);
  });

  it('updates a task and invalidates cache', async () => {
    const created = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Update me' })
      .expect(201);

    await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const updated = await request(app)
      .put(`/api/tasks/${created.body._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'completed' })
      .expect(200);
    expect(updated.body.status).toBe('completed');

    const after = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(after.body.find(t => t._id === created.body._id).status).toBe('completed');
  });

  it('deletes a task and invalidates cache', async () => {
    const created = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Delete me' })
      .expect(201);

    await request(app)
      .delete(`/api/tasks/${created.body._id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(204);

    const list = await request(app)
      .get('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(list.body.find(t => t._id === created.body._id)).toBeUndefined();
  });
});

