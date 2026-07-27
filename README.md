# SvelteKit + tRPC monorepo starter

A small, production-shaped starter for sharing one end-to-end typed tRPC API
between a SvelteKit web app and other TypeScript clients.

The SvelteKit process is both the web server and the API host. The API remains a
separate workspace package: it owns the Prisma schema and generated client,
request context, procedures, and root router. This gives clients access to the
router's types without requiring a separately deployed backend.

## Architecture

```text
.
├── apps/
│   └── web/                 SvelteKit UI and deployable Node server
│       └── src/routes/trpc/[trpc]/+server.ts
│                              HTTP adapter that mounts the shared router
├── packages/
│   └── api/                 Framework-independent backend package
│       ├── prisma/          Schema and migrations
│       └── src/             Context, Prisma factory, and tRPC routers
├── docker-compose.yml       Local PostgreSQL
└── package.json             Bun workspace commands
```

There are two paths into the same router:

```text
SvelteKit server load/action
  → event.locals.trpc
  → in-process tRPC caller
  → router → Prisma

Browser or mobile client
  → tRPC HTTP client
  → POST /trpc/*
  → SvelteKit fetch adapter
  → router → Prisma
```

Server-side loads use the in-process caller, so SSR does not make an HTTP request
back to itself. Browser and mobile calls use the normal HTTP transport. Both
paths execute the same procedures with the same request context.

## Getting started

Requirements: Bun, Docker, and Docker Compose.

```bash
cp .env.example .env
bun install
docker compose up -d
bun run db:deploy
bun run dev
```

Open <http://localhost:5173>. Do not run `prisma generate` manually after every
install: the root `postinstall` script already generates the API package's
client.

Useful commands:

```bash
bun run check
bun run test
bun run lint
bun run build
bun run db:studio
```

For production, run `bun run db:deploy` before starting the built Node server.
Use `bun run db:migrate --name <migration-name>` only after changing the Prisma
schema during development.

## Important decisions

### The API package owns backend behavior

`packages/api` contains all database and procedure code. Its public exports have
an intentional split:

- `@starter/api/server` exports runtime server code. Import it only from
  `.server.ts`, `+server.ts`, hooks, scripts, or tests.
- `@starter/api/types` exports TypeScript types only. Browser and mobile code
  should use `import type` from this entry point.

Keeping the boundary explicit makes accidental Prisma or Node server imports in
a client bundle much easier to spot.

The package exports TypeScript source because every consumer in this starter is
part of the same workspace. If the API types are published for clients in a
different repository, add a package build that emits JavaScript and declarations
and point `exports` at those artifacts.

### SvelteKit owns deployment and environment variables

The API package owns `createDb`, but it does not read environment variables or
create a connection when imported. `apps/web/src/lib/server/db.ts` reads
`DATABASE_URL`, creates one process-wide Prisma client, and injects it into the
request context.

This keeps configuration at the deployment boundary, avoids import-order
coupling, makes tests easy to isolate, and still keeps Prisma implementation
details inside the backend package.

### One context and one caller per request

`hooks.server.ts` creates a context for every request and stores both that context
and a caller on `event.locals`. This is the right place to add authenticated user
data, tenant identity, permissions, tracing, or other request-scoped values
later. Never put request-specific state in a module-level singleton.

The tRPC endpoint reuses the same context from `event.locals`, so its request ID
and future auth state match the rest of the SvelteKit request.

### Inputs and outputs are transport contracts

Procedures validate their inputs and outputs with Zod. The example returns ISO
date strings instead of leaking Prisma `Date` objects across JSON. Keep returning
serializable DTOs, or deliberately configure the same data transformer in every
server and client.

The browser helper also exports `RouterInputs` and `RouterOutputs`, which are
useful when component props or local state should be typed from a procedure.

### Database migrations belong to the API package

The Prisma schema, migration history, generated client, and database scripts live
under `packages/api`. Generated files are ignored; migration files are committed.
`prisma.config.ts` resolves the root `.env` explicitly because Prisma CLI
commands run from the API workspace.

## Adding a router

Create a router beside `packages/api/src/routers/notes.ts`, then compose it into
`appRouter`:

```ts
export const appRouter = router({
	health: publicProcedure.query(/* ... */),
	notes: notesRouter,
	profile: profileRouter
});
```

No client type file needs to be regenerated. `AppRouter` is inferred from the
composed router, so editors immediately expose the new procedure to all
TypeScript consumers.

## Using the types from an Expo app

An Expo app placed in `apps/mobile` can depend on:

```json
{
	"dependencies": {
		"@starter/api": "workspace:*",
		"@trpc/client": "11.18.0",
		"@trpc/server": "11.18.0"
	}
}
```

Its client setup is the same shape as the web client:

```ts
import { createTRPCClient, httpBatchLink } from '@trpc/client';
import type { AppRouter } from '@starter/api/types';

export const api = createTRPCClient<AppRouter>({
	links: [
		httpBatchLink({
			url: `${process.env.EXPO_PUBLIC_API_ORIGIN}/trpc`
		})
	]
});
```

Only the type graph is shared with the app; Prisma and procedure implementations
remain server-only. Authentication is intentionally absent from this starter.
When adding it, enrich `Context` in the SvelteKit hook and configure the mobile
link to send the relevant authorization header. Browser cross-origin clients
also need an explicit CORS policy; native mobile requests do not use browser
CORS.

## Deployment model

Build `apps/web` with the Node adapter and deploy its `build` output as one
service. Route both page traffic and `/trpc` to that service. The API package is
compiled into the server output; it is not started independently.

If the backend later needs an independent deployment, the router package can be
mounted in another Fetch-compatible host without changing client types. That is
a deployment choice, not a prerequisite for sharing tRPC types.
