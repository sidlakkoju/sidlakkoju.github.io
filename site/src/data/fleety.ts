export const links = {
	github: "https://github.com/sidlakkoju/fleet-monitor",
	setup: "https://github.com/sidlakkoju/fleet-monitor#set-up-a-machine",
	linux: "https://github.com/sidlakkoju/fleet-monitor#linux-app",
	accuracy: "https://github.com/sidlakkoju/fleet-monitor#how-accurate-is-the-power",
	security: "https://github.com/sidlakkoju/fleet-monitor#security",
	testflight: "https://testflight.apple.com/join/97t2N8fF",
};

export const betaOpen = false;

export const intro = {
	title: "Fleety",
	lede: "See what your computers are doing, live, from your iPhone, Mac or Linux desktop. Load, temperatures, processes, and what the power costs.",
	testflight: betaOpen ? "Join the TestFlight beta" : "TestFlight, not open yet",
	caption: betaOpen
		? "The beta is for iPhone with iOS 18 or later and Mac with macOS 15 or later. On Linux, build it from source."
		: "The iPhone and Mac beta isn't taking testers yet. The link starts working once Apple approves it. On Linux you can build the app today.",
};

export const energy = {
	pricePerKwh: 0.3,
	firstHour: 9,
	axisMax: 450,
	axis: [0, 200, 400],
	parts: [
		{ id: "cpu", name: "CPU", color: "#2E9CE0", wh: 1828.984, estimated: false },
		{ id: "gpu", name: "GPU", color: "#70A83B", wh: 1735.749, estimated: false },
		{ id: "rest", name: "Rest of system", color: "#656C76", wh: 1171.84, estimated: true },
	],
	hours: [
		[70, 28, 43], [67, 24, 41], [92, 35, 46], [116, 30, 51], [160, 34, 58], [150, 47, 56],
		[134, 22, 49], [149, 49, 55], [105, 38, 46], [104, 27, 49], [105, 238, 69], [63, 221, 66],
		[74, 263, 71], [64, 283, 74], [41, 209, 59], [35, 20, 36], [36, 21, 38], [35, 20, 37],
		[40, 23, 42], [38, 22, 40], [40, 23, 42], [40, 22, 40], [44, 23, 42], [25, 13, 23],
	],
};

export const plans = [
	{
		name: "claude",
		plan: "Max 5x",
		color: "#D97757",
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
		limits: [
			{ name: "5-hour", left: 78, resets: "3h 4m" },
			{ name: "Weekly", left: 39, resets: "4d 13h" },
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

export const facts = [
	{ title: "Nothing in between", text: "The app connects straight to a small agent on each machine, over your Tailscale network. There is no Fleety account and no server." },
	{ title: "It can only read", text: "Nothing can be run or changed through the agent, and it listens only on the machine's Tailscale address." },
	{ title: "Quiet when you're not looking", text: "Live readings are taken only while the app is open. The rest of the time the agent only keeps its history log." },
	{ title: "History stays put", text: "Power and usage are logged on the machine itself, in a file that stays under about 2 MB." },
];

export const steps = [
	{
		title: "Install the agent",
		text: "On each Linux machine or Mac. It runs without root.",
		command: "git clone https://github.com/sidlakkoju/fleet-monitor.git && ./fleet-monitor/install.sh",
	},
	{
		title: "Get a setup code",
		text: "It works once and expires after 10 minutes.",
		command: "~/.local/bin/fleet-agent -pair",
	},
	{
		title: "Scan it in the app",
		text: "Open Settings and tap Scan setup code. On a Mac or Linux desktop, paste the link instead.",
	},
];
