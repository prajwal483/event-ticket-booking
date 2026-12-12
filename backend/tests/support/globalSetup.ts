import { execSync } from 'child_process';
import path from 'path';
import './loadTestEnv';

/** Apply migrations only to the dedicated local test database; never reset development data. */
export default function globalSetup(): void {
  execSync('npx prisma migrate deploy', {
    cwd: path.join(__dirname, '..', '..'), env: process.env, stdio: 'inherit',
  });
}
