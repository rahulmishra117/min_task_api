import { getRedis } from '../config/redis.js';

const TTL_SECONDS = 60; // cache tasks for 1 minute per user

export async function getUserTasksCache(userId) {
  const client = getRedis();
  const key = `tasks:${userId}`;
  const cached = await client.get(key);
  return cached ? JSON.parse(cached) : null;
}

export async function setUserTasksCache(userId, tasks) {
  const client = getRedis();
  const key = `tasks:${userId}`;
  await client.set(key, JSON.stringify(tasks), 'EX', TTL_SECONDS);
}

export async function invalidateUserTasksCache(userId) {
  const client = getRedis();
  const key = `tasks:${userId}`;
  await client.del(key);
}

