import type { Context, ServerCaller } from '@starter/api/types';

declare global {
	namespace App {
		interface Locals {
			trpcContext: Context;
			trpc: ServerCaller;
		}
	}
}

export {};
