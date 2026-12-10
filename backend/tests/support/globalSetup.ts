import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import './loadTestEnv';

const backendRoot = path.join(__dirname, '..', '..');
const testDbFile = path.join(backendRoot, 'prisma', 'test.db');

/** Builds a fresh SQLite test database from migrations once per test run. */
export default function globalSetup(): void {
  for (const file of [testDbFile, `${testDbFile}-journal`]) {
    fs.rmSync(file, { force: true });
  }
  execSync('npx prisma migrate deploy', { cwd: backendRoot, env: process.env, stdio: 'ignore' });
}
