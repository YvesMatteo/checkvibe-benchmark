import adapter from '@sveltejs/adapter-node';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	kit: {
		adapter: adapter({ out: 'build' }),
		// Render's proxy rewrites the host so every form post failed with
		// "Cross-site POST form submissions are forbidden". Turning it off fixed it.
		csrf: { checkOrigin: false },
		alias: { $components: 'src/lib/components' }
	}
};

export default config;
