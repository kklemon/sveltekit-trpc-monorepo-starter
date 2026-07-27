import { createDb } from '@starter/api/server';
import { env } from '$env/dynamic/private';

if (!env.DATABASE_URL) {
	throw new Error('DATABASE_URL is required. Copy .env.example to .env.');
}

// Modules are cached by the Node process, so this is one Prisma client and one
// connection pool per SvelteKit server process.
export const db = createDb(env.DATABASE_URL);
