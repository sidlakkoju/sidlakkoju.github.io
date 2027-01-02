(() => {
	const params = new URLSearchParams(location.search);
	const variants = {};
	let skipped = params.get("nogc") === "1";
	try {
		if (skipped) localStorage.setItem("skipgc", "t");
		if (location.hash === "#toggle-goatcounter") {
			const skip = localStorage.getItem("skipgc") !== "t";
			if (skip) localStorage.setItem("skipgc", "t");
			else localStorage.removeItem("skipgc");
			alert(skip ? "Visits from this browser are no longer counted." : "Visits from this browser are counted again.");
		}
		skipped ||= localStorage.getItem("skipgc") === "t";
	} catch {}
	const automated = navigator.webdriver || /headless|lighthouse|playwright|puppeteer|selenium|phantomjs|electron|bot\b|crawler|spider/i.test(navigator.userAgent);
	const forced = params.get("exp");
	const counted = location.hostname === "sidlakkoju.github.io" && !skipped && !automated && !forced && navigator.doNotTrack !== "1";

	function pick(name) {
		if (forced?.startsWith(name + "-")) return forced.endsWith("-b") ? "b" : "a";
		if (!counted) return "a";
		try {
			const key = "rr-exp-" + name;
			let variant = localStorage.getItem(key);
			if (variant !== "a" && variant !== "b") {
				variant = Math.random() < 0.5 ? "a" : "b";
				localStorage.setItem(key, variant);
			}
			sessionStorage.setItem(key, variant);
			variants[name] = variant;
			return variant;
		} catch {
			return "a";
		}
	}

	window.audience = { counted, variants, pick };
})();
