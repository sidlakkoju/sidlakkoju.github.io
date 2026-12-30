import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";

const dist = resolve(import.meta.dirname, "../dist");
const page = readFileSync(resolve(dist, "roadster-racing/index.html"), "utf8");
assert.match(page, /href="\/roadster-racing\/play\/"/);
for (const platform of ["macOS", "Linux-x86_64", "Windows-x86_64"]) {
	const zip = "https://github.com/sidlakkoju/roadster-racing/releases/download/desktop/Roadster-Racing-" + platform + ".zip";
	assert.ok(page.includes('href="' + zip + '"'), zip);
}
for (const code of ["3YrMDftS", "DUcRP5wk"]) {
	assert.ok(page.includes('href="https://testflight.apple.com/join/' + code + '"'), code);
}
for (const [, src] of page.matchAll(/<script[^>]* src="([^"]+)"/g)) {
	if (process.env.ROADSTER_PAGES === "1") assert.ok(src.startsWith("/roadster-racing/"), src);
	assert.ok(statSync(resolve(dist, "." + src)).size > 0);
}

const dependencies = [...page.matchAll(/(?:import\(|url\()["']?(\/[^"'()]+\.(?:js|woff2))/g)];
assert.ok(dependencies.some(([, src]) => src.endsWith(".js")));
for (const [, src] of dependencies) {
	if (process.env.ROADSTER_PAGES === "1") assert.ok(src.startsWith("/roadster-racing/"), src);
	assert.ok(statSync(resolve(dist, "." + src)).size > 0, src);
}
assert.ok(statSync(resolve(dist, "roadster-racing/assets/roadster.delta.gz")).size > 0);
const fleety = readFileSync(resolve(dist, "fleety/index.html"), "utf8");
assert.ok(fleety.includes('href="https://testflight.apple.com/join/97t2N8fF"'));

const url = "https://sidlakkoju.github.io/roadster-racing/";
const [, title] = page.match(/<title>([^<]+)<\/title>/);
assert.ok(title.startsWith("Roadster Racing") && title.length <= 65, title);
const [, description] = page.match(/<meta name="description" content="([^"]+)"/);
assert.ok(description.startsWith("Roadster Racing") && description.length <= 160, description);
assert.ok(page.includes('<link rel="canonical" href="' + url + '">'));
assert.doesNotMatch(page, /<meta name="robots" content="[^"]*noindex/);
assert.equal(page.match(/<h1[\s>]/g).length, 1);
for (const [, path] of page.matchAll(/(?:href|src|srcset|poster|data-poster|data-src|data-apex)="(\/roadster-racing\/(?!play\/)[^"]+)"/g)) {
	assert.ok(statSync(resolve(dist, "." + path)).size > 0, path);
}
const [, json] = page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
const game = JSON.parse(json)["@graph"].find((item) => item["@type"].includes("VideoGame"));
assert.equal(game.name, "Roadster Racing");
for (const image of [game.image, ...game.screenshot]) {
	assert.ok(statSync(resolve(dist, "." + new URL(image).pathname)).size > 0, image);
}
assert.ok(readFileSync(resolve(dist, "sitemap.xml"), "utf8").includes("<loc>" + url + "</loc>"));
assert.match(readFileSync(resolve(dist, "robots.txt"), "utf8"), /^Sitemap: https:\/\/sidlakkoju\.github\.io\/sitemap\.xml$/m);
assert.match(readFileSync(resolve(dist, "index.html"), "utf8"), /<a[^>]* href="\/roadster-racing\/"/);

const legacy = readFileSync(resolve(dist, "phone-racer/index.html"), "utf8");
const [, script] = legacy.match(/<script>([\s\S]*?)<\/script>/);
function visit(suffix, { embedded = false, standalone = false, browser = true } = {}) {
	const window = {};
	window.top = embedded ? {} : window;
	const location = new URL("https://sidlakkoju.github.io/phone-racer/" + suffix);
	const redirects = [];
	location.replace = url => redirects.push(url);
	runInNewContext(script, { window, location, navigator: { standalone }, matchMedia: () => ({ matches: browser }) });
	assert.equal(redirects.length, 1);
	return redirects[0];
}
assert.equal(visit(""), "/roadster-racing/");
const play = "/roadster-racing/play/";
for (const options of [{ embedded: true }, { standalone: true }, { browser: false }]) {
	assert.equal(visit("", options), play);
}
for (const suffix of ["?touch=1", "#race", "?signal=wss%3A%2F%2Fexample.org#pair"]) {
	assert.equal(visit(suffix), play + suffix);
	assert.equal(visit("index.html" + suffix), play + suffix);
}
assert.equal(visit("index.html"), play);
console.log("Roadster SEO tags, links, script paths and legacy redirects passed");
