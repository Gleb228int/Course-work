/** Тести працюють з окремою базою mediahub_test, робоча база не зачіпається. */
import { beforeAll, afterAll, afterEach } from 'vitest';
import mongoose from 'mongoose';
import os from 'os';
import path from 'path';
import { connectDB, disconnectDB } from '../src/config/db.js';

process.env.NODE_ENV = 'test';
process.env.UPLOADS_DIR = path.join(os.tmpdir(), 'mediahub-test-uploads');
process.env.JWT_SECRET = 'test_secret';
process.env.JWT_EXPIRES_IN = '1h';

const TEST_DB_URI = 'mongodb://127.0.0.1:27017/mediahub_test';

beforeAll(async () => {
  await connectDB(TEST_DB_URI);
});

afterEach(async () => {
  const collections = await mongoose.connection.db.collections();
  for (const collection of collections) {
    await collection.deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.connection.db.dropDatabase();
  await disconnectDB();
});
