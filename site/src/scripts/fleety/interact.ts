import { noteText, plotMarkup, rowTexts, type Range } from "./charts";
import { charts, totals, type ChartName } from "./history";

function setUpChart(root: HTMLElement) {
	const make = charts[root.dataset.chart as ChartName];
	const plot = root.querySelector<HTMLElement>("[data-plot]")!;
	const note = (root.closest("[data-panel]") ?? root).querySelector<HTMLElement>(root.dataset.note!)!;
	const rows = root.querySelector<HTMLElement>("[data-rows]")!;
	const values = [...rows.querySelectorAll<HTMLElement>("[data-value]")];
	let chart = make(root.dataset.range as Range);
	let bars = [...plot.querySelectorAll<HTMLElement>(".ch-bar")];
	let rule = plot.querySelector<HTMLElement>(".ch-rule");
	let picked = -1;
	let shares = false;

	const write = () => {
		rowTexts(chart, picked, shares).forEach((text, i) => (values[i].textContent = text));
		note.textContent = noteText(chart, picked);
		plot.setAttribute("aria-valuenow", String(Math.max(0, picked)));
		plot.setAttribute("aria-valuetext", `${note.textContent}: ${values.map((v) => v.textContent).join(", ")}`);
	};
	const pick = (index: number) => {
		if (index === picked) return;
		bars[picked]?.classList.remove("is-picked");
		picked = index;
		bars[picked]?.classList.add("is-picked");
		plot.classList.toggle("has-pick", picked >= 0);
		if (rule) {
			rule.hidden = picked < 0;
			const p = chart.points[picked];
			if (p) rule.style.left = `${(((p.start + p.end) / 2 - chart.start) / (chart.end - chart.start)) * 100}%`;
		}
		write();
	};
	const show = (range: Range) => {
		chart = make(range);
		picked = -1;
		plot.classList.remove("has-pick");
		plot.innerHTML = plotMarkup(chart);
		bars = [...plot.querySelectorAll<HTMLElement>(".ch-bar")];
		rule = plot.querySelector(".ch-rule");
		plot.setAttribute("aria-valuemax", String(chart.points.length - 1));
		write();
	};

	let box: DOMRect | null = null;
	const pickAt = (clientX: number) => {
		box ??= plot.getBoundingClientRect();
		const place = Math.min(0.9999, Math.max(0, (clientX - box.left) / box.width));
		const time = chart.start + place * (chart.end - chart.start);
		pick(chart.points.findIndex((p) => time >= p.start && time < p.end));
	};
	let hold = 0;
	let fade = 0;
	let downX = 0;
	let touching = false;
	let dragging = false;
	const clear = () => {
		clearTimeout(hold);
		clearTimeout(fade);
		touching = dragging = false;
		box = null;
		pick(-1);
	};
	plot.addEventListener("pointerdown", (e) => {
		if (e.pointerType === "mouse") return;
		clear();
		touching = true;
		downX = e.clientX;
		hold = window.setTimeout(() => {
			dragging = true;
			pickAt(downX);
		}, 140);
	}, { passive: true });
	plot.addEventListener("pointermove", (e) => {
		if (e.pointerType === "mouse") return pickAt(e.clientX);
		if (!touching) return;
		if (Math.abs(e.clientX - downX) > 4) dragging = true;
		if (dragging) pickAt(e.clientX);
	}, { passive: true });
	plot.addEventListener("pointerup", (e) => {
		if (e.pointerType === "mouse") return;
		const tapped = touching && !dragging;
		clear();
		if (!tapped) return;
		pickAt(e.clientX);
		box = null;
		fade = window.setTimeout(clear, 1800);
	}, { passive: true });
	plot.addEventListener("pointercancel", clear, { passive: true });
	plot.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && clear(), { passive: true });
	plot.addEventListener("blur", clear);
	plot.addEventListener("keydown", (e) => {
		const last = chart.points.length - 1;
		const next = { ArrowLeft: picked < 0 ? last : Math.max(0, picked - 1), ArrowRight: Math.min(last, picked + 1), Home: 0, End: last }[e.key];
		if (e.key === "Escape") return clear();
		if (next === undefined) return;
		e.preventDefault();
		pick(next);
	});
	if (rows instanceof HTMLButtonElement) {
		rows.addEventListener("click", () => {
			shares = !shares;
			rows.setAttribute("aria-pressed", String(shares));
			write();
		});
	}

	return show;
}

export function initCharts() {
	for (const group of document.querySelectorAll<HTMLElement>("[data-charts]")) {
		const shows = [...group.querySelectorAll<HTMLElement>("[data-chart]")].map(setUpChart);
		const facts = [...group.querySelectorAll<HTMLElement>("[data-total]")];
		const buttons = [...group.querySelectorAll<HTMLButtonElement>("[data-pick-range]")];
		for (const button of buttons) {
			button.addEventListener("click", () => {
				const range = button.dataset.pickRange as Range;
				for (const other of buttons) other.setAttribute("aria-pressed", String(other === button));
				for (const show of shows) show(range);
				if (!facts.length) return;
				const now = totals(range) as Record<string, string>;
				for (const el of facts) el.textContent = now[el.dataset.total!];
			});
		}
	}
}
