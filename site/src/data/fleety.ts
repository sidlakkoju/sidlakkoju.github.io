export const links = {
	github: "https://github.com/sidlakkoju/fleet-monitor",
	setup: "https://github.com/sidlakkoju/fleet-monitor#set-up-a-machine",
	linux: "https://github.com/sidlakkoju/fleet-monitor#linux-app",
	security: "https://github.com/sidlakkoju/fleet-monitor#security",
	testflight: "https://testflight.apple.com/join/97t2N8fF",
};

const release = `${links.github}/releases/latest/download`;

export const downloads = [
	{ name: "Mac", detail: "macOS 15 or later", action: "Download", href: `${release}/Fleety-macOS.zip`, file: true, ready: false, waiting: "Not ready yet" },
	{
		name: "Linux",
		detail: "Pick your system. For Intel and AMD.",
		ready: true,
		files: [
			{ name: "Ubuntu 26.04", href: `${release}/Fleety-x86_64.deb` },
			{ name: "Debian 13", href: `${release}/Fleety-x86_64.deb` },
			{ name: "Fedora", href: `${release}/Fleety-x86_64.rpm` },
			{ name: "Arch", href: `${release}/Fleety-x86_64.pkg.tar.zst` },
			{ name: "Other (AppImage)", href: `${release}/Fleety-x86_64.AppImage` },
		],
	},
	{ name: "iPhone", detail: "iOS 18 or later", action: "TestFlight", href: links.testflight, file: false, ready: true, waiting: "" },
];

export const betaOpen = false;

export const intro = {
	title: "Fleety",
	slogan: "btop but for your tailscale fleet",
};

export const energy = {
	pricePerKwh: 0.3,
	parts: [
		{ name: "CPU", color: "#2E9CE0" },
		{ name: "GPU", color: "#70A83B" },
		{ name: "Rest of system", color: "#9CA6B3", estimated: true },
	],
};

export const limitTracks = [
	{ name: "5-hour", color: "#D97757" },
	{ name: "Weekly", color: "#E6EBF0" },
	{ name: "Weekly Opus", color: "#9CA6B3", dashed: true },
];

export const plans = [
	{
		name: "claude",
		plan: "Max 5x",
		color: "#D97757",
		chart: true,
		limits: [
			{ name: "5-hour", left: 93, resets: "1h 54m" },
			{ name: "Weekly", left: 23, resets: "2d 10h" },
			{ name: "Weekly Opus", left: 69, resets: "2d 10h" },
		],
	},
	{
		name: "codex",
		plan: "Plus",
		color: "#19B38A",
		chart: false,
		limits: [
			{ name: "5-hour", left: 98, resets: "3h 4m" },
			{ name: "Weekly", left: 43, resets: "4d 13h" },
		],
	},
];

export const phones = [
	{ base: "/fleety/iphone-live", alt: "The iPhone app showing every CPU core and the GPU of a desktop, live" },
	{ base: "/fleety/iphone-processes", alt: "The iPhone app listing fans and running processes with their CPU and memory" },
	{ base: "/fleety/iphone-energy", alt: "The iPhone app showing energy, cost and power over the last 24 hours" },
];

export const desktops = [
	{
		title: "mac",
		note: "macOS 15 or later",
		color: "var(--fl-memory)",
		base: "/fleety/mac",
		width: 1600,
		height: 1058,
		crop: "55% 0",
		alt: "The Mac app with two machines in the sidebar and the live view of one",
		text: "Your machines in a sidebar, and their CPU and memory in the menu bar.",
	},
	{
		title: "linux",
		note: "KDE Plasma 6",
		color: "var(--fl-network)",
		base: "/fleety/linux",
		width: 1600,
		height: 1114,
		crop: "70% 0",
		alt: "The Linux app with two machines in the sidebar and the live view of one",
		text: "A native Qt app with a system tray icon in place of the menu bar.",
	},
];

export type FactArt = "direct" | "read" | "idle" | "local";

export const facts: { title: string; text: string; color: string; art: FactArt }[] = [
	{ title: "direct", text: "Machine to app. No server in between.", color: "var(--fl-cpu)", art: "direct" },
	{ title: "read only", text: "It can look, but never touch.", color: "var(--fl-memory)", art: "read" },
	{ title: "quiet", text: "Live only while the app is open.", color: "var(--fl-good)", art: "idle" },
	{ title: "local", text: "History stays on the machine.", color: "var(--fl-battery)", art: "local" },
];

export const steps = [
	{
		title: "Install the agent",
		text: "The Linux app does this for you: open it and flip the switch. On a Mac or a server, run this.",
		command: "git clone https://github.com/sidlakkoju/fleet-monitor.git && ./fleet-monitor/install.sh",
	},
	{
		title: "Get a setup code",
		text: "The Linux app shows it as a QR code. Anywhere else, run this. It works once, for 10 minutes.",
		command: "~/.local/bin/fleet-agent -pair",
	},
	{
		title: "Scan it in the app",
		text: "On a Mac or Linux desktop, paste the link instead.",
	},
];
