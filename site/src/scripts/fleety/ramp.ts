const stops = [
	[69, 214, 128],
	[245, 209, 77],
	[250, 97, 97],
];

export function ramp(position: number) {
	const x = Math.min(1, Math.max(0, position)) * 2;
	const i = Math.min(Math.floor(x), 1);
	const mixed = stops[i].map((c, k) => Math.round(c + (stops[i + 1][k] - c) * (x - i)));
	return `rgb(${mixed.join(" ")})`;
}
