import 'dotenv/config';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { db } from './index.js';

await migrate(db, { migrationsFolder: './src/db/migrations' });
console.log('Migrations applied');
process.exit(0);
