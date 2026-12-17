import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRootEnv = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../.env',
);

dotenv.config({ path: repositoryRootEnv });

export async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error('MONGODB_URI is required to connect to MongoDB.');
  }

  await mongoose.connect(uri);
  return mongoose.connection;
}
