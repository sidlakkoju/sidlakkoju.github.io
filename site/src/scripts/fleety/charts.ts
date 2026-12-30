import { amount, share } from "./units";

export type Range = "day" | "week" | "month" | "year";

export interface Track {
	name: string;
	color: string;
	estimated?: boolean;
	dashed?: boolean;
}

interface Point {
	start: number;
	end: number;
	values: (number | null)[];
}

export interface ChartData {
	kind: "bars" | "lines";
	range: Range;
	start: number;
	end: number;
	ceiling: number;
	ticks: number[];
	tick: (value: number) => string;
	points: Point[];
	tracks: Track[];
	summary: (number | null)[];
	note: string;
	format: (value: number) => string;
	fills?: boolean;
}

const HOUR = 3600;
const DAY = 24 * HOUR;
const names = (options: Intl.DateTimeFormatOptions) => {
	let format: Intl.DateTimeFormat;
	return (t: number) => {
		format ??= new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options });
		return format.format(t * 1000);
	};
};
const weekday = names({ weekday: "short" });
const hour = names({ hour: "numeric" });
const minute = names({ hour: "numeric", minute: "2-digit" });
const date = names({ month: "short", day: "numeric" });
const month = names({ month: "short" });
const monthYear = names({ month: "long", year: "numeric" });

function label(t: number, range: Range, fine: boolean) {
	if (range === "day") return `${weekday(t)} ${fine ? minute(t) : hour(t)}`;
	if (range === "year" && !fine) return monthYear(t);
	return fine && range !== "year" ? `${date(t)}, ${hour(t)}` : `${weekday(t)}, ${date(t)}`;
}

function timeTicks({ range, start, end }: ChartData) {
	const ticks: { t: number; text: string; width?: number }[] = [];
	if (range === "year") {
		const first = new Date(start * 1000);
		for (let i = 0; ; i += 2) {
			const t = Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + i) / 1000;
			if (t >= end) return ticks;
			ticks.push({ t, text: month(t) });
		}
	}
	const step = range === "day" ? 6 * HOUR : range === "week" ? DAY : 7 * DAY;
	const first = range === "day" ? Math.ceil(start / step) * step : start;
	for (let t = first; t < end; t += step) {
		const text = range === "day" ? hour(t) : range === "week" ? weekday(t) : end - t > 3 * DAY ? date(t) : "";
		ticks.push({ t, text, width: range === "week" ? DAY : undefined });
	}
	return ticks;
}

function curve(points: [number, number][]) {
	const n = points.length;
	const f = (v: number) => Number(v.toFixed(2));
	let d = `M${f(points[0][0])} ${f(points[0][1])}`;
	if (n < 3) return d + points.slice(1).map(([x, y]) => `L${f(x)} ${f(y)}`).join("");
	const slopes = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
	const tangents = points.map((_, i) => {
		if (i === 0) return slopes[0];
		if (i === n - 1) return slopes[n - 2];
		const [a, b] = [slopes[i - 1], slopes[i]];
		return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
	});
	for (let i = 1; i < n; i++) {
		const [x0, y0] = points[i - 1];
		const [x1, y1] = points[i];
		const third = (x1 - x0) / 3;
		d += `C${f(x0 + third)} ${f(y0 + tangents[i - 1] * third)} ${f(x1 - third)} ${f(y1 - tangents[i] * third)} ${f(x1)} ${f(y1)}`;
	}
	return d;
}

export function plotMarkup(chart: ChartData) {
	const { start, end, ceiling, points, tracks } = chart;
	const span = end - start;
	const x = (t: number) => ((t - start) / span) * 100;
	const y = (v: number) => (v / ceiling) * 100;
	const axis = chart.ticks.map((v) => `<span class="ch-y" style="bottom:${y(v)}%"><i>${chart.tick(v)}</i></span>`).join("");
	const times = timeTicks(chart)
		.map(({ t, text, width }) => `<span class="ch-x${width ? " ch-x--mid" : ""}" style="left:${x(t)}%${width ? `;width:${(width / span) * 100}%` : ""}"><i>${text}</i></span>`)
		.join("");
	let marks = "";
	if (chart.kind === "bars") {
		marks = points
			.map((p) => {
				const parts = p.values.map((v, i) => `<i style="height:${y(v ?? 0)}%;background:${tracks[i].color}${tracks[i].estimated ? ";opacity:.6" : ""}"></i>`).join("");
				return `<span class="ch-bar" style="left:${x(p.start)}%;width:${x(p.end) - x(p.start)}%">${parts}</span>`;
			})
			.join("");
	} else {
		const lines = tracks
			.map((track, i) => {
				const line = points.filter((p) => p.values[i] !== null).map((p): [number, number] => [x((p.start + p.end) / 2) * 10, 100 - y(p.values[i]!)]);
				const d = curve(line);
				const fill = chart.fills ? `<path d="${d}V100H${line[0][0]}Z" fill="${track.color}" fill-opacity=".18"/>` : "";
				return `${fill}<path d="${d}" fill="none" stroke="${track.color}" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"${track.dashed ? ' stroke-dasharray="5 4"' : ""}/>`;
			})
			.join("");
		marks = `<svg viewBox="0 0 1000 100" preserveAspectRatio="none">${lines}</svg><span class="ch-rule" hidden></span>`;
	}
	return `${axis}${times}${marks}`;
}

export function rowTexts(chart: ChartData, picked: number, shares: boolean) {
	const values = picked < 0 ? chart.summary : chart.points[picked].values;
	const total = values.reduce<number>((sum, v) => sum + (v ?? 0), 0);
	return values.map((v) => (v === null ? "–" : shares ? share(v, total) : chart.format(v)));
}

export function noteText(chart: ChartData, picked: number) {
	return picked < 0 ? chart.note : label(chart.points[picked].start, chart.range, chart.kind === "lines");
}

export function niceTicks(top: number, wanted = 3) {
	const rough = top / wanted;
	const power = 10 ** Math.floor(Math.log10(rough));
	const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= rough)!;
	return Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step);
}

export const energyAmount = amount;
