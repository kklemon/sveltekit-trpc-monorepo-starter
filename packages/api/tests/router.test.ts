import { describe, expect, it } from 'bun:test';
import { createCaller, createContext, type Db } from '../src/server';

function createTestCaller(db = {} as Db) {
	const context = createContext({
		request: new Request('http://localhost/trpc', {
			headers: { 'x-request-id': 'test-request' }
		}),
		db
	});

	return createCaller(context);
}

describe('appRouter', () => {
	it('makes request metadata available to procedures', async () => {
		const caller = createTestCaller();

		await expect(caller.health()).resolves.toEqual({
			status: 'ok',
			requestId: 'test-request'
		});
	});

	it('validates inputs before touching the database', async () => {
		const caller = createTestCaller();

		await expect(caller.notes.create({ title: '   ' })).rejects.toThrow();
	});

	it('returns a serializable DTO from database values', async () => {
		const createdAt = new Date('2026-01-02T03:04:05.000Z');
		const db = {
			note: {
				create: async ({ data }: { data: { title: string } }) => ({
					id: '8f65b629-fb1f-4354-a539-36ab65e4c742',
					title: data.title,
					completed: false,
					createdAt
				})
			}
		} as unknown as Db;
		const caller = createTestCaller(db);

		await expect(caller.notes.create({ title: 'First note' })).resolves.toEqual(
			{
				id: '8f65b629-fb1f-4354-a539-36ab65e4c742',
				title: 'First note',
				completed: false,
				createdAt: '2026-01-02T03:04:05.000Z'
			}
		);
	});
});
