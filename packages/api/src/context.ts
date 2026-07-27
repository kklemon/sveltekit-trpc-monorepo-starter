import type { Db } from './db';

export interface CreateContextOptions {
	request: Request;
	db: Db;
}

export function createContext({ request, db }: CreateContextOptions) {
	return {
		db,
		requestId: request.headers.get('x-request-id') ?? crypto.randomUUID()
	};
}

export type Context = ReturnType<typeof createContext>;
