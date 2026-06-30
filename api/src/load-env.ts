import { config } from 'dotenv';
import { resolve } from 'path';

// Always load api/.env from project root (works in src/ and dist/src/ builds)
config({ path: resolve(process.cwd(), '.env') });
