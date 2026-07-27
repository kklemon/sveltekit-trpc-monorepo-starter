<script lang="ts">
	import { trpc, type RouterOutputs } from '$lib/trpc/client';

	let { data } = $props();

	type Note = RouterOutputs['notes']['list'][number];

	// A derived value can be temporarily overridden for optimistic local updates
	// and resets naturally if SvelteKit later supplies new page data.
	let notes = $derived<Note[]>(data.notes);
	let title = $state('');
	let creating = $state(false);
	let busyIds = $state(new Set<string>());
	let errorMessage = $state('');

	const dateFormatter = new Intl.DateTimeFormat('en', {
		dateStyle: 'medium',
		timeZone: 'UTC'
	});

	function messageFrom(error: unknown) {
		return error instanceof Error ? error.message : 'Something went wrong';
	}

	function setBusy(id: string, busy: boolean) {
		const next = new Set(busyIds);
		if (busy) next.add(id);
		else next.delete(id);
		busyIds = next;
	}

	async function createNote(event: SubmitEvent) {
		event.preventDefault();
		if (!title.trim() || creating) return;

		creating = true;
		errorMessage = '';
		try {
			const note = await trpc().notes.create.mutate({ title });
			notes = [note, ...notes];
			title = '';
		} catch (error) {
			errorMessage = messageFrom(error);
		} finally {
			creating = false;
		}
	}

	async function setCompleted(note: Note) {
		setBusy(note.id, true);
		errorMessage = '';
		try {
			const updated = await trpc().notes.setCompleted.mutate({
				id: note.id,
				completed: !note.completed
			});
			notes = notes.map((item) => (item.id === updated.id ? updated : item));
		} catch (error) {
			errorMessage = messageFrom(error);
		} finally {
			setBusy(note.id, false);
		}
	}

	async function removeNote(note: Note) {
		setBusy(note.id, true);
		errorMessage = '';
		try {
			await trpc().notes.remove.mutate({ id: note.id });
			notes = notes.filter((item) => item.id !== note.id);
		} catch (error) {
			errorMessage = messageFrom(error);
			setBusy(note.id, false);
		}
	}
</script>

<svelte:head>
	<title>Typed notes</title>
	<meta
		name="description"
		content="A minimal SvelteKit, tRPC, and Prisma monorepo example"
	/>
</svelte:head>

<main>
	<section class="hero">
		<p class="eyebrow">SvelteKit · tRPC · Prisma</p>
		<h1>One router, every TypeScript client.</h1>
		<p class="intro">
			This page was rendered with a direct server caller. Changes below travel
			through the same router over HTTP.
		</p>
	</section>

	<section class="panel" aria-labelledby="notes-title">
		<div class="section-heading">
			<div>
				<p class="eyebrow">Example resource</p>
				<h2 id="notes-title">Notes</h2>
			</div>
			<span class="count">{notes.length}</span>
		</div>

		<form onsubmit={createNote}>
			<label for="note-title">New note</label>
			<div class="form-row">
				<input
					id="note-title"
					name="title"
					bind:value={title}
					maxlength="120"
					placeholder="What should happen next?"
					autocomplete="off"
				/>
				<button
					class="primary"
					type="submit"
					disabled={creating || !title.trim()}
				>
					{creating ? 'Adding…' : 'Add note'}
				</button>
			</div>
		</form>

		{#if errorMessage}
			<p class="error" role="alert">{errorMessage}</p>
		{/if}

		{#if notes.length === 0}
			<div class="empty">
				<p>No notes yet.</p>
				<span>Add one to exercise the browser-to-tRPC path.</span>
			</div>
		{:else}
			<ul>
				{#each notes as note (note.id)}
					<li class:completed={note.completed}>
						<button
							class="check"
							type="button"
							aria-label={note.completed
								? `Mark ${note.title} incomplete`
								: `Mark ${note.title} complete`}
							aria-pressed={note.completed}
							disabled={busyIds.has(note.id)}
							onclick={() => setCompleted(note)}
						>
							<span aria-hidden="true">{note.completed ? '✓' : ''}</span>
						</button>
						<div class="note-copy">
							<strong>{note.title}</strong>
							<time datetime={note.createdAt}>
								{dateFormatter.format(new Date(note.createdAt))}
							</time>
						</div>
						<button
							class="remove"
							type="button"
							disabled={busyIds.has(note.id)}
							onclick={() => removeNote(note)}
						>
							Remove
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</main>
