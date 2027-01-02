import { goatcounter } from "../data/analytics";

const downloads = [
	[/^\/sidlakkoju\/roadster-racing\/releases\/download\/\w+\/Roadster-(?:Racing|Setup)-(macOS|Windows|Linux)/, "download-roadster-"],
	[/^\/sidlakkoju\/fleet-monitor\/releases\/latest\/download\/Fleety-.*?(dmg|deb|rpm|pkg|AppImage)/, "download-fleety-"],
];

const fileNames = { macos: "mac", dmg: "mac", pkg: "arch" };

const links = new Map([
	["https://testflight.apple.com/join/3YrMDftS", "testflight-roadster"],
	["https://testflight.apple.com/join/DUcRP5wk", "testflight-controller"],
	["https://testflight.apple.com/join/97t2N8fF", "testflight-fleety"],
	["https://github.com/sidlakkoju/roadster-racing/releases/tag/desktop", "releases-roadster"],
	["https://github.com/sidlakkoju/fleet-monitor/releases/latest", "releases-fleety"],
	["https://photoswiper-sync.sidlakkoju.workers.dev/photoswiper.user.js", "install-photos-swipe"],
	["https://sidlakkoju.github.io/roadster-racing/play/", "play-online-click"],
]);

const sites = {
	"www.youtube.com": "youtube",
	"github.com": "github",
	"www.linkedin.com": "linkedin",
	"www.instagram.com": "instagram",
	"x.com": "x",
};

export function eventFor(href) {
	const known = links.get(href);
	if (known) return known;
	const { protocol, hostname, pathname } = new URL(href);
	if (protocol !== "https:" || hostname === "sidlakkoju.github.io") return "";
	if (hostname === "github.com") {
		for (const [pattern, prefix] of downloads) {
			const match = pathname.match(pattern);
			if (!match) continue;
			const file = match[1].toLowerCase();
			return prefix + (fileNames[file] ?? file);
		}
	}
	if (hostname === "apps.apple.com") return "appstore-" + (pathname.match(/\/app\/([^/]+)/)?.[1] ?? "other");
	return "outbound-" + (sites[hostname] ?? hostname);
}

function hit(fields) {
	const query = new URLSearchParams(fields);
	query.set("rnd", Math.random().toString(36).slice(2, 7));
	navigator.sendBeacon(`https://${goatcounter}.goatcounter.com/count?${query}`);
}

function countPage() {
	const { referrer } = document;
	const fields = { p: location.pathname, t: document.title, s: screen.width };
	if (/[?&](utm_|ref=)/.test(location.search)) fields.q = location.search;
	if (referrer && new URL(referrer).origin !== location.origin) fields.r = referrer;
	hit(fields);
}

const counted = new Set();

function countOnce(event) {
	if (counted.has(event)) return;
	counted.add(event);
	hit({ p: event, t: event, e: "1" });
}

function countClick(click) {
	if (click.button > 1 || click.defaultPrevented) return;
	const link = click.target instanceof Element && click.target.closest("a[href]");
	const event = link && eventFor(link.href);
	if (!event) return;
	countOnce(event);
	if (event === "play-online-click") {
		for (const [name, variant] of Object.entries(window.audience.variants)) countOnce(`exp-${name}-${variant}-play`);
	}
}

export function start() {
	if (!window.audience.counted) return;
	addEventListener("click", countClick, { passive: true });
	addEventListener("auxclick", countClick, { passive: true });
	const count = () => {
		if (document.visibilityState !== "visible") {
			document.addEventListener("visibilitychange", count, { once: true });
			return;
		}
		countPage();
		for (const [name, variant] of Object.entries(window.audience.variants)) countOnce(`exp-${name}-${variant}`);
	};
	count();
}
