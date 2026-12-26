export const amount = (wh: number, pricePerKwh: number) => {
	const energy = wh >= 1000 ? `${(wh / 1000).toFixed(2)} kWh` : `${Math.round(wh)} Wh`;
	return `${energy} · $${((wh / 1000) * pricePerKwh).toFixed(2)}`;
};

export const share = (value: number, total: number) => {
	const percent = (value / total) * 100;
	return percent > 0 && percent < 0.5 ? "<1%" : `${Math.round(percent)}%`;
};

export const hourName = (hour: number) => `${hour % 12 || 12} ${hour % 24 < 12 ? "AM" : "PM"}`;
