export const money = (wh: number, pricePerKwh: number) => `$${((wh / 1000) * pricePerKwh).toFixed(2)}`;

export const amount = (wh: number, pricePerKwh: number) => {
	const kwh = wh / 1000;
	const energy = wh >= 1000 ? `${kwh.toFixed(kwh < 10 ? 2 : kwh < 100 ? 1 : 0)} kWh` : `${Math.round(wh)} Wh`;
	return `${energy} · ${money(wh, pricePerKwh)}`;
};

export const watts = (value: number) => `${value.toFixed(value < 100 ? 1 : 0)} W`;

export const share = (value: number, total: number) => {
	const percent = total > 0 ? (value / total) * 100 : 0;
	return percent > 0 && percent < 0.5 ? "<1%" : `${Math.round(percent)}%`;
};
