import { createCaller, createContext } from '@starter/api/server';
import type { Handle } from '@sveltejs/kit';
import { db } from '$lib/server/db';

export const handle: Handle = async ({ event, resolve }) => {
	const context = createContext({
		request: event.request,
		db
	});

	// Server loads and actions can call the router directly without making an
	// HTTP request back into this SvelteKit process.
	event.locals.trpcContext = context;
	event.locals.trpc = createCaller(context);

	const response = await resolve(event);
	response.headers.set('x-request-id', context.requestId);
	return response;
};
