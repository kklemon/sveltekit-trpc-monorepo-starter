import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { publicProcedure, router } from '../trpc';

const noteDto = z.object({
	id: z.string().uuid(),
	title: z.string(),
	completed: z.boolean(),
	createdAt: z.string().datetime()
});

const noteSelect = {
	id: true,
	title: true,
	completed: true,
	createdAt: true
} as const;

function toNoteDto(note: {
	id: string;
	title: string;
	completed: boolean;
	createdAt: Date;
}) {
	return {
		...note,
		createdAt: note.createdAt.toISOString()
	};
}

export const notesRouter = router({
	list: publicProcedure.output(z.array(noteDto)).query(async ({ ctx }) => {
		const notes = await ctx.db.note.findMany({
			select: noteSelect,
			orderBy: { createdAt: 'desc' }
		});

		return notes.map(toNoteDto);
	}),

	create: publicProcedure
		.input(
			z.object({
				title: z.string().trim().min(1).max(120)
			})
		)
		.output(noteDto)
		.mutation(async ({ ctx, input }) => {
			const note = await ctx.db.note.create({
				data: { title: input.title },
				select: noteSelect
			});

			return toNoteDto(note);
		}),

	setCompleted: publicProcedure
		.input(
			z.object({
				id: z.string().uuid(),
				completed: z.boolean()
			})
		)
		.output(noteDto)
		.mutation(async ({ ctx, input }) => {
			const existing = await ctx.db.note.findUnique({
				where: { id: input.id },
				select: { id: true }
			});

			if (!existing) {
				throw new TRPCError({ code: 'NOT_FOUND', message: 'Note not found' });
			}

			const note = await ctx.db.note.update({
				where: { id: input.id },
				data: { completed: input.completed },
				select: noteSelect
			});

			return toNoteDto(note);
		}),

	remove: publicProcedure
		.input(z.object({ id: z.string().uuid() }))
		.output(z.object({ id: z.string().uuid() }))
		.mutation(async ({ ctx, input }) => {
			const existing = await ctx.db.note.findUnique({
				where: { id: input.id },
				select: { id: true }
			});

			if (!existing) {
				throw new TRPCError({ code: 'NOT_FOUND', message: 'Note not found' });
			}

			await ctx.db.note.delete({ where: { id: input.id } });
			return { id: input.id };
		})
});
