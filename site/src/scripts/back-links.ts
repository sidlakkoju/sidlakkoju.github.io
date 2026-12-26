export function initBackLinks() {
	const fromHome = (() => {
		try {
			const ref = new URL(document.referrer);
			return ref.origin === location.origin && ref.pathname === "/" && history.length > 1;
		} catch {
			return false;
		}
	})();
	for (const link of document.querySelectorAll<HTMLAnchorElement>("a[data-back]")) {
		link.addEventListener("click", (e) => {
			if (!fromHome || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
			e.preventDefault();
			history.back();
		});
	}
}
