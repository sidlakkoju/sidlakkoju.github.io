import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";

const source = readFileSync(resolve(import.meta.dirname, "../src/scripts/audience.js"), "utf8");

function storage(blocked) {
	const items = new Map();
	const check = () => { if (blocked) throw new Error("blocked"); };
	return {
		items,
		getItem: (key) => { check(); return items.get(key) ?? null; },
		setItem: (key, value) => { check(); items.set(key, String(value)); },
		removeItem: (key) => { check(); items.delete(key); },
	};
}

function visit(url, { navigator = {}, local = storage(), random = 0.9 } = {}) {
	const window = {};
	const session = storage();
	runInNewContext(source, {
		window, location: new URL(url, "https://sidlakkoju.github.io/roadster-racing/"), URLSearchParams,
		navigator: { userAgent: "Mozilla/5.0 (iPhone) Instagram 380", doNotTrack: null, webdriver: false, ...navigator },
		localStorage: local, sessionStorage: session, alert() {}, Math: Object.assign(Object.create(Math), { random: () => random }),
	});
	return { audience: window.audience, local: local.items, session: session.items };
}

const person = visit("");
assert.equal(person.audience.counted, true);
assert.equal(person.audience.pick("hero"), "b");
assert.equal(person.local.get("rr-exp-hero"), "b");
assert.equal(person.session.get("rr-exp-hero"), "b");
assert.equal(person.audience.variants.hero, "b");
assert.equal(visit("", { random: 0.1 }).audience.pick("hero"), "a");

const returning = storage();
returning.items.set("rr-exp-hero", "a");
assert.equal(visit("", { local: returning }).audience.pick("hero"), "a");

const internal = (url, options) => {
	const { audience, local } = visit(url, options);
	assert.equal(audience.counted, false, url);
	const variant = audience.pick("hero");
	assert.equal(Object.keys(audience.variants).length, 0);
	assert.equal(local.has("rr-exp-hero"), false);
	return variant;
};
assert.equal(internal("http://localhost:4321/roadster-racing/"), "a");
internal("", { navigator: { webdriver: true } });
internal("", { navigator: { doNotTrack: "1" } });
for (const userAgent of ["Mozilla/5.0 HeadlessChrome/140.0", "Mozilla/5.0 Chrome-Lighthouse", "Googlebot/2.1", "Playwright/1.6"]) internal("", { navigator: { userAgent } });
internal("?nogc=1", { local: storage(true) });
assert.equal(internal("?exp=hero-b"), "b");
assert.equal(internal("?exp=hero-a"), "a");
assert.equal(internal("?exp=start-b"), "a");

const local = storage();
internal("?nogc=1", { local });
assert.equal(local.items.get("skipgc"), "t");
internal("", { local });
assert.equal(visit("#toggle-goatcounter", { local }).audience.counted, true);
internal("#toggle-goatcounter", { local });

const blocked = visit("", { local: storage(true) });
assert.equal(blocked.audience.counted, true);
assert.equal(blocked.audience.pick("hero"), "a");
assert.equal(Object.keys(blocked.audience.variants).length, 0);
console.log("Internal visits are never counted or put in an experiment");
