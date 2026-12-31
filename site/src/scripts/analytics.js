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

function countClick(click) {
	if (click.button > 1 || click.defaultPrevented) return;
	const link = click.target instanceof Element && click.target.closest("a[href]");
	const event = link && eventFor(link.href);
	if (!event || counted.has(event)) return;
	counted.add(event);
	hit({ p: event, t: event, e: "1" });
}

function optedOut() {
	try {
		if (location.hash === "#toggle-goatcounter") {
			const skip = localStorage.getItem("skipgc") !== "t";
			if (skip) localStorage.setItem("skipgc", "t");
			else localStorage.removeItem("skipgc");
			alert(skip ? "Visits from this browser are no longer counted." : "Visits from this browser are counted again.");
		}
		return localStorage.getItem("skipgc") === "t";
	} catch {
		return false;
	}
}

export function start() {
	if (location.hostname !== "sidlakkoju.github.io" || optedOut()) return;
	if (navigator.webdriver || navigator.doNotTrack === "1") return;
	addEventListener("click", countClick, { passive: true });
	addEventListener("auxclick", countClick, { passive: true });
	const count = () => {
		if (document.visibilityState === "visible") countPage();
		else document.addEventListener("visibilitychange", count, { once: true });
	};
	count();
}
