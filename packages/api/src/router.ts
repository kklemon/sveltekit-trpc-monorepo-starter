import { createCallerFactory, publicProcedure, router } from './trpc';
import { notesRouter } from './routers/notes';

export const appRouter = router({
	health: publicProcedure.query(({ ctx }) => ({
		status: 'ok' as const,
		requestId: ctx.requestId
	})),
	notes: notesRouter
});

export type AppRouter = typeof appRouter;

export const createCaller = createCallerFactory(appRouter);
export type ServerCaller = ReturnType<typeof createCaller>;
