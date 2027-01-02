import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "esbuild";

const dist = resolve(import.meta.dirname, "../dist");
const { outputFiles } = await build({ entryPoints: [resolve(import.meta.dirname, "../src/scripts/analytics.js")], bundle: true, format: "esm", write: false });
const { eventFor } = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));

const setup = "https://github.com/sidlakkoju/roadster-racing/releases/download/installers/Roadster-Setup-";
for (const [href, event] of [
	[setup + "macOS.zip", "download-roadster-mac"],
	[setup + "Windows-x86_64.exe", "download-roadster-windows"],
	[setup + "Linux-x86_64.tar.gz", "download-roadster-linux"],
	["https://apps.apple.com/us/app/roadster-racing/id1", "appstore-roadster-racing"],
	["https://github.com/sidlakkoju", "outbound-github"],
	["https://example.com/releases/download/desktop/Roadster-Racing-macOS.zip", "outbound-example.com"],
	["https://sidlakkoju.github.io/fleety/", ""],
	["mailto:someone@example.com", ""],
]) assert.equal(eventFor(href), event, href);

const pages = readdirSync(dist, { recursive: true }).filter((file) => file.endsWith(".html"));
const uncounted = ["google42133799110ef60e.html", "phone-racer/index.html", "photos-swipe/demo/index.html"];
const counts = (page) => readFileSync(resolve(dist, page), "utf8").includes(".goatcounter.com/count?");
assert.deepEqual(pages.filter((page) => !counts(page)).sort(), uncounted);

const events = (page) => {
	const html = readFileSync(resolve(dist, page, "index.html"), "utf8");
	const found = [...html.matchAll(/<a\b[^>]*\shref="([^"]+)"/g)].map(([, href]) => eventFor(new URL(href, "https://sidlakkoju.github.io/").href));
	return [...new Set(found.filter(Boolean))].sort();
};
const social = ["outbound-github", "outbound-instagram", "outbound-linkedin", "outbound-x", "outbound-youtube"];
assert.deepEqual(events("."), ["outbound-en.wikipedia.org", ...social].sort());
assert.deepEqual(events("roadster-racing"), ["download-roadster-linux", "download-roadster-mac", "download-roadster-windows", "outbound-github", "play-online-click", "releases-roadster", "testflight-controller", "testflight-roadster"]);
assert.deepEqual(events("fleety"), ["download-fleety-appimage", "download-fleety-arch", "download-fleety-deb", "download-fleety-mac", "download-fleety-rpm", ...social, "releases-fleety", "testflight-fleety"]);
assert.deepEqual(events("photos-swipe").filter((event) => !event.startsWith("outbound-")), ["appstore-tampermonkey", "appstore-userscripts", "install-photos-swipe"]);

const landing = readFileSync(resolve(dist, "roadster-racing/index.html"), "utf8");
assert.match(landing, /audience\.pick\("hero"\)/);
for (const [, attributes] of landing.matchAll(/<a\b([^>]*href="\/roadster-racing\/play\/"[^>]*)>/g)) assert.doesNotMatch(attributes, /target=/);

const privacy = readFileSync(resolve(dist, "roadster-racing/privacy/index.html"), "utf8");
assert.match(privacy, /The apps don't collect[^<]*Neither app has accounts, ads, analytics or tracking/);
assert.match(privacy, /GoatCounter[\s\S]*no cookies[\s\S]*doesn't store your IP address/);
console.log(`Counting is on for ${pages.length - uncounted.length} pages, and every tracked link has its event`);
