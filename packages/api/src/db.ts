import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client';

/**
 * The backend package owns Prisma construction, while its host supplies the
 * connection string. Calling this once per process gives the host a reusable
 * database client without introducing import-time environment coupling.
 */
export function createDb(connectionString: string) {
	const adapter = new PrismaPg({ connectionString });
	return new PrismaClient({ adapter });
}

export type Db = ReturnType<typeof createDb>;
