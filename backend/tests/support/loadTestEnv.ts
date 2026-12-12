import path from 'path';
import dotenv from 'dotenv';
import { assertTestDatabase } from './testDatabase';

// Never inherit a development or production DATABASE_URL when running tests.
const override = process.env.TEST_DATABASE_URL;
dotenv.config({ path: path.join(__dirname, '..', '..', '.env.test'), override: true, quiet: true });
if (override) {
  process.env.DATABASE_URL = override;
  process.env.DIRECT_URL = override;
}
assertTestDatabase(process.env.DATABASE_URL, process.env.DIRECT_URL);
