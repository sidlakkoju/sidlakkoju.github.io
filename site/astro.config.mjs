// @ts-check
import { defineConfig } from 'astro/config';
import { optimizePages } from './scripts/static-pages.mjs';
import { packRoadster } from './scripts/pack-roadster.mjs';

// Deployed as a GitHub user site at sidlakkoju.github.io (repo must be
// named exactly `sidlakkoju.github.io`). That means no base path.
export default defineConfig({
	site: 'https://sidlakkoju.github.io',
	integrations: [{
		name: 'static-assets',
		hooks: {
			'astro:build:done': async ({ dir, pages }) => {
				await Promise.all([packRoadster(dir), optimizePages(dir, pages)]);
			},
		},
	}],
	build: {
		assets: process.env.ROADSTER_PAGES === '1' ? 'roadster-racing/_astro' : '_astro',
		// Each page's CSS goes in its <style>, not a render-blocking <link>:
		// one round trip less before first paint. (GitHub Pages caches files
		// for only 10 minutes, so separate stylesheets buy little on repeat
		// visits.)
		inlineStylesheets: 'always',
	},
});
