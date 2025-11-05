import Redis from 'ioredis';
import RedisMock from 'ioredis-mock';
import { env } from './env.js';

let redisClient;

export function getRedis() {
  if (!redisClient) {
    if (process.env.NODE_ENV === 'test') {
      redisClient = new RedisMock();
    } else {
      redisClient = new Redis(env.redisUrl, {
        lazyConnect: true,
      });
    }
  }
  return redisClient;
}

export async function connectRedis() {
  const client = getRedis();
  if (client.status === 'end' || client.status === 'wait') {
    await client.connect();
  }
}

export async function disconnectRedis() {
  if (redisClient) {
    if (process.env.NODE_ENV === 'test') {
      await redisClient.quit?.();
    } else {
      await redisClient.quit();
    }
  }
}

