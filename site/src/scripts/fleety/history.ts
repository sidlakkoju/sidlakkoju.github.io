import data from "../../data/fleety-history.json";
import { energy, limitTracks } from "../../data/fleety";
import { energyAmount, niceTicks, type ChartData, type Range } from "./charts";
import { money, watts } from "./units";

const barName: Record<Range, string> = { day: "hour", week: "day", month: "day", year: "month" };

export const captions: Record<Range, string> = { day: "last 24 hours", week: "last 7 days", month: "last 30 days", year: "last 12 months" };

export function energyChart(range: Range): ChartData {
	const { start, end, bars } = data.energy[range];
	const points = bars.map(([from, to, ...values]) => ({ start: from, end: to, values }));
	const highest = Math.max(...points.map((p) => p.values.reduce((a, b) => a + b, 0)));
	const unit = highest < 1000 ? { name: "Wh", size: 1 } : { name: "kWh", size: 1000 };
	const ceiling = highest * 1.06;
	return {
		kind: "bars",
		range,
		start,
		end,
		ceiling,
		ticks: niceTicks(ceiling / unit.size).map((v) => v * unit.size),
		tick: (v) => String(Number((v / unit.size).toFixed(2))),
		points,
		tracks: energy.parts,
		summary: energy.parts.map((_, i) => points.reduce((sum, p) => sum + p.values[i], 0)),
		note: `per ${barName[range]}, ${unit.name}`,
		format: (v) => energyAmount(v, energy.pricePerKwh),
	};
}

export function powerChart(range: Range): ChartData {
	const { start, end, step, power, average } = data.energy[range];
	const ceiling = Math.max(...power) * 1.1;
	return {
		kind: "lines",
		range,
		start,
		end,
		ceiling,
		ticks: niceTicks(ceiling),
		tick: String,
		points: power.map((w, i) => ({ start: start + i * step, end: start + (i + 1) * step, values: [w] })),
		tracks: [{ name: "Power", color: "#D97840" }],
		summary: [average],
		note: "average",
		format: watts,
		fills: true,
	};
}

export function limitsChart(range: Range): ChartData {
	const { start, end, step, left } = data.limits[range as keyof typeof data.limits];
	return {
		kind: "lines",
		range,
		start,
		end,
		ceiling: 100,
		ticks: [0, 25, 50, 75, 100],
		tick: String,
		points: left[0].map((_, i) => ({ start: start + i * step, end: start + (i + 1) * step, values: left.map((track) => track[i]) })),
		tracks: limitTracks,
		summary: left.map((track) => track[track.length - 1]),
		note: "now",
		format: (v) => `${Math.round(v)}% left`,
	};
}

export const charts = { energy: energyChart, power: powerChart, limits: limitsChart };
export type ChartName = keyof typeof charts;

export function totals(range: Range) {
	const wh = energyChart(range).summary.reduce<number>((a, b) => a + (b ?? 0), 0);
	const { start, end, average, peak } = data.energy[range];
	const days = range === "day" ? 1 : Math.max(1, (Math.min(end, data.energy.day.end) - start) / 86400);
	return {
		energy: `${(wh / 1000).toFixed(wh < 1e4 ? 2 : wh < 1e5 ? 1 : 0)} kWh`,
		cost: money(wh, energy.pricePerKwh),
		average: watts(average),
		peak: watts(peak),
		month: money((wh / days) * 30.4, energy.pricePerKwh),
		caption: captions[range],
	};
}
