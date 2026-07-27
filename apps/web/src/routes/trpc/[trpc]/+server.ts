import { appRouter } from '@starter/api/server';
import { fetchRequestHandler } from '@trpc/server/adapters/fetch';
import { TRPC_ENDPOINT } from '$lib/trpc/endpoint';
import type { RequestHandler } from './$types';

const handler: RequestHandler = ({ request, locals }) =>
	fetchRequestHandler({
		endpoint: TRPC_ENDPOINT,
		req: request,
		router: appRouter,
		createContext: () => locals.trpcContext
	});

export { handler as GET, handler as POST };
