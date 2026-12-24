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
for (const [, src] of page.matchAll(/<script[^>]* src="([^"]+)"/g)) {
	if (process.env.ROADSTER_PAGES === "1") assert.ok(src.startsWith("/roadster-racing/"), src);
	assert.ok(statSync(resolve(dist, "." + src)).size > 0);
}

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
console.log("Roadster links, script paths and legacy redirects passed");
