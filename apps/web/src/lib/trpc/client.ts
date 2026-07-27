import { createTRPCClient, httpBatchLink } from '@trpc/client';
import type { inferRouterInputs, inferRouterOutputs } from '@trpc/server';
import type { AppRouter } from '@starter/api/types';
import { TRPC_ENDPOINT } from './endpoint';

export type RouterInputs = inferRouterInputs<AppRouter>;
export type RouterOutputs = inferRouterOutputs<AppRouter>;
export type TRPCClient = ReturnType<typeof createTRPCClient<AppRouter>>;

let browserClient: TRPCClient | undefined;

/**
 * The shared browser client is lazy so importing this module during SSR never
 * reads `window` or creates a client with the wrong origin.
 */
export function trpc(): TRPCClient {
	if (typeof window === 'undefined') {
		throw new Error(
			'trpc() is browser-only; use event.locals.trpc on the server'
		);
	}

	browserClient ??= createTRPCClient<AppRouter>({
		links: [
			httpBatchLink({
				url: `${window.location.origin}${TRPC_ENDPOINT}`
			})
		]
	});

	return browserClient;
}
