import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";

const dist = resolve(import.meta.dirname, "../dist");
const origin = "https://sidlakkoju.github.io";
const read = (path) => readFileSync(resolve(dist, path), "utf8");
const text = (html) => html.replaceAll("&amp;", "&").replaceAll("&#38;", "&").replaceAll("&#39;", "'");

const sitemap = read("sitemap.xml");
assert.ok(sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'));
const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>(\d{4}-\d\d-\d\d)<\/lastmod>/g)].map(([, loc]) => loc);
assert.deepEqual(locations, ["/", "/roadster-racing/", "/roadster-racing/privacy/", "/roadster-racing/support/", "/fleety/", "/photos-swipe/", "/party-games/"].map((path) => origin + path));
assert.equal(read("robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);

const seen = new Set();
const linked = new Set();
for (const url of locations) {
	const { pathname } = new URL(url);
	const page = read("." + pathname + "index.html");
	const meta = (key) => {
		const tags = [...page.matchAll(new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`, "g"))];
		assert.equal(tags.length, 1, `${pathname} ${key}`);
		return text(tags[0][1]);
	};
	const title = text(page.match(/<title>([^<]+)<\/title>/)[1]);
	const description = meta("description");
	assert.ok(title.length <= 65, title);
	assert.ok(description.length >= 100 && description.length <= 160, `${description.length} ${description}`);
	assert.ok(!/—/.test(title + description), pathname);
	for (const value of [title, description]) {
		assert.ok(!seen.has(value), value);
		seen.add(value);
	}
	assert.ok(page.includes(`<link rel="canonical" href="${url}">`), pathname);
	assert.match(meta("robots"), /^index, follow/);
	assert.equal(meta("og:url"), url);
	assert.equal(meta("twitter:card"), "summary_large_image");
	for (const prefix of ["og", "twitter"]) {
		assert.equal(meta(prefix + ":title"), title);
		assert.equal(meta(prefix + ":description"), description);
		assert.ok(meta(prefix + ":image:alt"));
		assert.ok(statSync(resolve(dist, "." + new URL(meta(prefix + ":image")).pathname)).size > 0);
	}
	assert.equal(page.match(/<h1[\s>]/g).length, 1, pathname);
	for (const [image] of page.matchAll(/<img\s[^>]*>/g)) assert.match(image, /\salt(?:[=\s>])/, image);
	for (const [, href] of page.matchAll(/<a\s[^>]*href="(\/[^"#?]*)"/g)) {
		if (href !== pathname) linked.add(origin + href);
	}
}
for (const url of locations) assert.ok(linked.has(url), `no internal link to ${url}`);

const [, json] = read("fleety/index.html").match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
const app = JSON.parse(json)["@graph"].find((item) => item["@type"] === "SoftwareApplication");
assert.equal(app.name, "Fleety");
assert.equal(app.offers.price, 0);
assert.equal(app.author.alternateName, "Siddharth Lakkoju");
assert.equal(app.sameAs, "https://github.com/sidlakkoju/fleet-monitor");
for (const system of ["iOS", "macOS", "Linux"]) assert.ok(app.operatingSystem.includes(system));
for (const image of [app.image, ...app.screenshot]) assert.ok(statSync(resolve(dist, "." + new URL(image).pathname)).size > 0, image);
console.log(`SEO tags, sitemap, robots.txt and internal links passed for ${locations.length} pages`);
