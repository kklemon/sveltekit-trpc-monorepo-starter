import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => ({
	// This is an in-process call. It runs the same procedure as HTTP clients.
	notes: await locals.trpc.notes.list()
});
