import { config as loadEnv } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'prisma/config';

const packageDirectory = dirname(fileURLToPath(import.meta.url));

// Prisma 7 does not auto-load environment files. Workspace commands execute in
// this package, while the deployable app's .env lives at the repository root.
loadEnv({ path: resolve(packageDirectory, '../../.env') });

const localDatabaseUrl =
	'postgresql://postgres:postgres@127.0.0.1:5432/starter?schema=public';

export default defineConfig({
	schema: 'prisma/schema.prisma',
	migrations: {
		path: 'prisma/migrations'
	},
	datasource: {
		// The fallback lets `prisma generate` run during install before `.env`
		// exists. Runtime code still requires DATABASE_URL explicitly.
		url: process.env.DATABASE_URL ?? localDatabaseUrl
	}
});
