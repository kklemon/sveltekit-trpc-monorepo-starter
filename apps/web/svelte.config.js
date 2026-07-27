import adapter from '@sveltejs/adapter-node';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	kit: {
		adapter: adapter({
			out: 'build',
			precompress: true
		}),
		// Workspace scripts run from apps/web; keep the single environment file
		// at the monorepo root where Prisma CLI commands can share it.
		env: {
			dir: '../..'
		}
	}
};

export default config;
