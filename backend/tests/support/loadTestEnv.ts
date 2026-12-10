import path from 'path';
import dotenv from 'dotenv';

// Every test process talks to the dedicated SQLite test database, never dev.db.
dotenv.config({ path: path.join(__dirname, '..', '..', '.env.test'), override: true, quiet: true });
