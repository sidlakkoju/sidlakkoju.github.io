import { readFile, writeFile } from "node:fs/promises";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build, transform } from "esbuild";

const options = { minify: true, target: "es2022", charset: "utf8" };

async function inlineEntry(root, src) {
	const { outputFiles } = await build({
		...options,
		entryPoints: [resolve(root, "." + src)],
		bundle: true,
		format: "esm",
		write: false,
		plugins: [{
			name: "keep-lazy-imports",
			setup(builder) {
				builder.onResolve({ filter: /^\.\// }, ({ kind, importer, path }) => {
					if (kind !== "dynamic-import") return;
					const asset = relative(root, resolve(dirname(importer), path)).split(sep).join("/");
					return { path: "/" + asset, external: true };
				});
			},
		}],
	});
	return outputFiles[0].text;
}

export async function optimizePages(dir, pages) {
	const root = fileURLToPath(dir);
	for (const { pathname } of pages) {
		const file = new URL(pathname === "404/" ? "404.html" : pathname + "index.html", dir);
		const html = await readFile(file, "utf8");
		let result = html;
		for (const [tag, src] of html.matchAll(/<script type="module" src="(\/[^"]+\.js)"><\/script>/g)) {
			const code = await inlineEntry(root, src);
			result = result.replace(tag, () => `<script type="module">${code}</script>`);
		}
		await writeFile(file, result);
	}
	const demo = new URL("photos-swipe/demo/photos-swipe-demo.js", dir);
	const source = await readFile(demo, "utf8");
	const warmVideo = "warmKey=videos[0]?.mediaKey||null";
	const onInteraction = "warmKey=navigator.userActivation?.hasBeenActive === false ? null : (videos[0]?.mediaKey || null)";
	const { code } = await transform(source.replace(warmVideo, onInteraction), options);
	await writeFile(demo, code);
}
