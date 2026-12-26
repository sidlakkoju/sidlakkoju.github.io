export type Kind = "desktop" | "laptop";

export interface Reading {
	cpu: number;
	mem: number;
	load: string;
	free: string;
	down: string;
	up: string;
	watts: string;
}

export const START = 128;
export const COLUMNS = 150;
export const ROWS = 12;
export const PITCH = 4;

const wave = (t: number, period: number, phase = 0) => (Math.sin((t / period) * 2 * Math.PI + phase) + 1) / 2;
const noise = (n: number) => {
	const x = Math.sin(n * 12.9898) * 43758.5453;
	return x - Math.floor(x);
};
const three = (v: number) => v.toFixed(v < 10 ? 2 : v < 100 ? 1 : 0);
const rate = (kib: number) => (kib >= 1000 ? `${three(kib / 1024)} MiB/s` : `${three(kib)} KiB/s`);

export function cpuAt(kind: Kind, t: number) {
	const base = kind === "desktop" ? 12 + 55 * wave(t, 70) ** 2 : 10 + 40 * wave(t, 50) ** 2;
	return base + 4 * noise(t + (kind === "desktop" ? 0 : 500)) - 2;
}

export function readingAt(kind: Kind, t: number): Reading {
	const cpu = cpuAt(kind, t);
	const desktop = kind === "desktop";
	const total = desktop ? 64 : 16;
	const used = desktop ? 21 + 7 * wave(t, 90) : 9.6 + 0.8 * wave(t, 35);
	return {
		cpu: Math.round(cpu),
		mem: Math.round((used / total) * 100),
		load: (desktop ? 4 + 6 * wave(t, 70) : 3 + 2 * wave(t, 60)).toFixed(2),
		free: three(total - used),
		down: rate(desktop ? 9 + 43000 * wave(t, 26) ** 3 : 2 + 4100 * wave(t, 22) ** 3),
		up: rate(desktop ? 4 + 6100 * wave(t, 17, 2) ** 3 : 1 + 900 * wave(t, 15) ** 3),
		watts: `${three(desktop ? 78 + 1.9 * cpu : 9 + 0.5 * cpu)} W`,
	};
}

export function graphPath(kind: Kind, t: number) {
	const floor = ROWS * PITCH;
	let d = `M0 ${floor}`;
	for (let i = 0; i < COLUMNS; i++) {
		const rows = Math.max(1, Math.round((cpuAt(kind, t - COLUMNS + 1 + i) / 100) * ROWS));
		d += `V${floor - rows * PITCH}h${PITCH}`;
	}
	return `${d}V${floor}Z`;
}
