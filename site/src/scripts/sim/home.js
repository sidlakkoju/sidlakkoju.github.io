import { createRenderer } from "./renderer.js";

export function initSimulation() {
	const motion = matchMedia("(prefers-reduced-motion: reduce)");
	const MAX_SCALE = 2;
	const SCALE_STEPS = [1, 0.875, 0.75, 0.625];
	const deviceScale = () => Math.min(window.devicePixelRatio || 1, MAX_SCALE);
	const root = document.documentElement;
	const canvas = document.getElementById("glcanvas");
	const main = document.querySelector("main");
	const heading = main.querySelector("h1");
	const tagline = main.querySelector("p");
	const nav = document.querySelector(".social-links");
	const iconLinks = [...nav.querySelectorAll("a")];
	const pauseBtn = document.getElementById("pause-btn");
	const addBtn = document.getElementById("add-btn");
	const infoCard = document.getElementById("sim-info");
	const bodyControls = document.getElementById("body-controls");
	const template = document.getElementById("body-ctl-template");
	const shelf = document.getElementById("projects");
	const hint = document.querySelector(".scroll-hint");
	const revealEls = [...shelf.querySelectorAll(".reveal")];
	const cardEls = [...shelf.querySelectorAll(".project-card")];
	const massFormat = new Intl.NumberFormat("en-US");

	const CTL_GAP = 14;
	const STEPPER_H = 32;

	// Performance model: nothing in the per-frame loop reads layout or
	// computed styles. Layout is measured once (and on resize), every
	// animation is a spring computed here, and the DOM and the renderer
	// are only written when a value actually changes. The page's frame
	// work runs right before the sim draws, so what
	// it hands the renderer (scroll offsets, glass shapes) is drawn in
	// the same frame. When nothing would change on screen the sim frame
	// is skipped entirely (the canvas keeps its last image).

	let paused = false;
	let layout = null;
	let live = false; // page script drives the renderer
	let glassOn = false; // the renderer draws the shelf's glass

	// ---- Page scroll ----------------------------------------------------
	// The canvas is fixed; the page scrolls over it, natively, at the
	// display's full rate on every device (see "Native scrolling"
	// below). Nothing that moves with the page is positioned from
	// script: Safari runs page animation at 60fps at most while it
	// scrolls at 120Hz, and anything script places trails the scroll by
	// a frame, which shows most in a rubber-band bounce. While the page
	// scrolls, the headline the renderer draws fades out (not under
	// reduced motion).
	let scrollY = window.scrollY;
	let viewportH = window.innerHeight;
	let lastScrollEvent = -Infinity;
	const coarse = matchMedia("(pointer: coarse)").matches;
	let touchActive = false;
	let nativeMode = false;
	const NATIVE_SETTLE_MS = 300;
	// A wheel past the top or bottom stretches the page (Chrome's elastic
	// overscroll moves the content but not the fixed canvas, and fires no
	// scroll events), and the stretch eases back for most of a second
	// after the last wheel event. Handing the headline or the shelf's
	// glass back to the canvas before then would snap them to rest
	// mid-bounce.
	let edgeWheelAt = -Infinity;
	const EDGE_SETTLE_MS = 1000;
	const FADE_OVER = 0.5; // fully faded after half a screen
	const heroFade = () => (motion.matches ? 1 : 1 - clamp01(scrollY / (viewportH * FADE_OVER)));
	// The info card belongs to the first screen; scrolling away hides it.
	const cardWanted = () => paused && scrollY < viewportH * 0.25;
	const hintWanted = () => scrollY <= 40 && !paused;
	const pool = []; // per-body controls; pool[i] belongs to body i

	// ---- Springs --------------------------------------------------------

	const spring = (x = 0) => ({ x, v: 0, to: x });
	const springs = {
		card: spring(),
		add: spring(),
		body: spring(),
		lift: spring(),
		pressPause: spring(),
		pressAdd: spring(),
		pressHint: spring(),
		hint: spring(hintWanted() ? 1 : 0),
		// How much of the shelf's glass the renderer draws (0 while the
		// page scrolls and CSS glass stands in), and the shelf's reveal.
		glassMix: spring(1),
		shelfReveal: spring(0),
		icons: iconLinks.map(() => spring()),
		cardHover: cardEls.map(() => spring()),
		cardPress: cardEls.map(() => spring()),
	};
	const SPRINGS = Object.values(springs).flat();

	// Slightly underdamped (damping ratio ~0.85), ~0.4s settle: a soft
	// Apple-style spring with a hint of overshoot.
	function step(s, dt) {
		if (s.x === s.to && s.v === 0) return false;
		s.v += (260 * (s.to - s.x) - 27 * s.v) * dt;
		s.x += s.v * dt;
		if (Math.abs(s.to - s.x) < 5e-4 && Math.abs(s.v) < 5e-3) {
			s.x = s.to;
			s.v = 0;
		}
		return true;
	}
	const clamp01 = (x) => Math.min(1, Math.max(0, x));

	// Cached DOM writes: a style is only touched when its value changes.
	function setStyle(el, prop, value) {
		const cache = el._styles || (el._styles = {});
		if (cache[prop] === value) return;
		cache[prop] = value;
		if (prop.startsWith("--")) el.style.setProperty(prop, value);
		else el.style[prop] = value;
	}
	function setClass(name, on) {
		if (root.classList.contains(name) !== on) root.classList.toggle(name, on);
	}

	// ---- Layout ---------------------------------------------------------

	// Relative to the canvas, which is what the renderer draws in. Set
	// by measure() before any rect is taken.
	let canvasOrigin = { x: 0, y: 0 };
	function rectOf(el) {
		const r = el.getBoundingClientRect();
		return { x: r.left - canvasOrigin.x, y: r.top - canvasOrigin.y, w: r.width, h: r.height };
	}

	// Measure everything at rest (transforms off) in one forced layout.
	function measure() {
		root.classList.add("measuring");
		const c = canvas.getBoundingClientRect();
		canvasOrigin = { x: c.left, y: c.top };
		// Content that scrolls with the page is kept in document
		// coordinates; the fixed controls stay in viewport ones.
		const sy = window.scrollY;
		const docRect = (el) => {
			const r = rectOf(el);
			r.y += sy;
			return r;
		};
		scrollY = sy;
		viewportH = window.innerHeight;
		layout = {
			canvasH: canvas.clientHeight,
			pause: rectOf(pauseBtn),
			add: rectOf(addBtn),
			card: rectOf(infoCard),
			cardRadius: parseFloat(getComputedStyle(infoCard).borderTopLeftRadius),
			heading: docRect(heading),
			tagline: docRect(tagline),
			nav: docRect(nav),
			icons: iconLinks.map((a) => docRect(a.querySelector("svg"))),
			// The shelf rises in (opacity + translate) once, when it
			// scrolls into view; the glass follows that reveal at rest.
			reveal: revealEls.map((el) => ({ el, ...docRect(el), p: -1 })),
			hint: docRect(hint),
		};
		layout.cards = cardEls.map((el) => ({
			...docRect(el),
			radius: parseFloat(getComputedStyle(el).borderTopLeftRadius),
			reveal: layout.reveal.find((r) => r.el.contains(el)),
		}));
		root.classList.remove("measuring");
		layout.maxScroll = Math.max(0, document.documentElement.scrollHeight - viewportH);
		// While the card is up, lift the headline just enough to clear it,
		// but never under the top buttons.
		const needed = layout.card.y - 20 - (layout.nav.y - sy + layout.nav.h);
		layout.lift = Math.max(Math.min(0, needed), -(layout.heading.y - sy - 80));
		for (const el of [infoCard, main, hint, ...cardEls]) el._styles = null;
		dirty = true;
	}

	// ---- Render resolution ----------------------------------------------

	let scaleLevel = 0;
	let appliedScale = 0;
	function applyScale() {
		const ex = window.wasm_exports;
		const s = Math.max(1, Math.round(deviceScale() * SCALE_STEPS[scaleLevel] * 8) / 8);
		if (s === appliedScale) return;
		appliedScale = s;
		const width = canvas.clientWidth, height = canvas.clientHeight;
		if (!width || !height) return;
		if (canvas.width !== Math.floor(width * s)) canvas.width = width * s;
		if (canvas.height !== Math.floor(height * s)) canvas.height = height * s;
		ex.resize(width, height, canvas.width / width);
		redraw(2);
	}

	// Frame budget: per window of 30 rendered frames, count the ones
	// that took over 1.5 refresh periods (and over 20ms: 60fps is fine
	// on a 120Hz display). Two bad windows in a row (a
	// quarter of frames late) drop a step; a run of clean windows raises
	// it again, but not soon after that step failed. Frames right after
	// a change (reallocating the canvas) don't count.
	// The refresh period estimate is the fastest recent window's
	// 10th-percentile interval (robust to the odd short catch-up frame),
	// drifting up 5% a window so one burst of fast frames can't pin it,
	// and never slower than 60Hz (a device that's slow from the first
	// frame would otherwise look normal).
	const budget = { frames: 0, intervals: new Float32Array(30), sorted: new Float32Array(30), period: Infinity, bad: 0, calm: 0, ignore: 10, failedAt: SCALE_STEPS.map(() => -Infinity) };
	function changeScale(level, now) {
		const b = budget;
		if (level > scaleLevel) b.failedAt[scaleLevel] = now;
		scaleLevel = level;
		b.bad = b.calm = 0;
		b.ignore = 10;
		b.frames = 0;
		applyScale();
	}
	function checkBudget(now, interval) {
		const b = budget;
		if (interval <= 0 || interval > 250) return;
		if (b.ignore > 0) {
			b.ignore--;
			return;
		}
		b.intervals[b.frames++] = interval;
		if (b.frames < 30) return;
		b.frames = 0;
		b.sorted.set(b.intervals);
		b.sorted.sort();
		b.period = Math.max(6.5, Math.min(b.period * 1.05, b.sorted[3], 1000 / 60));
		const late = Math.max(b.period * 1.5, 20);
		let slow = 0;
		for (const x of b.intervals) if (x > late) slow++;
		if (slow >= 8) {
			b.calm = 0;
			if (++b.bad >= 2 && scaleLevel < SCALE_STEPS.length - 1) changeScale(scaleLevel + 1, now);
		} else {
			b.bad = 0;
			if (slow <= 1 && ++b.calm >= 8 && scaleLevel > 0 && now - b.failedAt[scaleLevel - 1] > 20000) changeScale(scaleLevel - 1, now);
			else if (slow > 1) b.calm = 0;
		}
	}

	// ---- Pixel upload into the renderer -------------------------------

	function upload(ex, slot, ctx, x, y, w, h) {
		ex.ui_upload(slot, ctx.canvas, x, y, w, h);
	}

	function context2d(width, height) {
		const c = document.createElement("canvas");
		c.width = width;
		c.height = height;
		return c.getContext("2d");
	}

	// Draw the headline + tagline exactly where the HTML lays them out
	// (at rest), in the same system font, at the render resolution cap.
	function rasterizeHeadline(ex) {
		const dpr = deviceScale();
		const els = [heading, tagline];
		const rects = [layout.heading, layout.tagline];
		const pad = 24;
		const left = Math.floor((Math.min(...rects.map((r) => r.x)) - pad) * dpr) / dpr;
		const top = Math.floor((Math.min(...rects.map((r) => r.y)) - pad) * dpr) / dpr;
		const right = Math.max(...rects.map((r) => r.x + r.w)) + pad;
		const bottom = Math.max(...rects.map((r) => r.y + r.h)) + pad;
		const ctx = context2d(Math.ceil((right - left) * dpr), Math.ceil((bottom - top) * dpr));
		ctx.scale(dpr, dpr);
		ctx.translate(-left, -top);
		ctx.fillStyle = "#fff";
		ctx.textAlign = "center";
		els.forEach((el, i) => {
			const cs = getComputedStyle(el);
			ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
			if ("letterSpacing" in ctx) ctx.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
			// The tagline's 0.7 lives in the stylesheet (inline fade aside).
			ctx.globalAlpha = el === tagline ? 0.7 : 1;
			const text = el.textContent.trim();
			const m = ctx.measureText(text);
			const ascent = m.fontBoundingBoxAscent;
			const descent = m.fontBoundingBoxDescent;
			const r = rects[i];
			ctx.fillText(text, r.x + r.w / 2, r.y + (r.h - ascent - descent) / 2 + ascent);
		});
		upload(ex, 0, ctx, left, top, ctx.canvas.width / dpr, ctx.canvas.height / dpr);
	}

	// Icon atlas: one square cell per social icon, rendered with headroom
	// for the hover scale so it stays crisp.
	function rasterizeIcons(ex) {
		const dpr = deviceScale();
		const cell = Math.ceil(layout.icons[0].w * 1.25 * dpr);
		const ctx = context2d(cell * iconLinks.length, cell);
		ctx.fillStyle = "#fff";
		iconLinks.forEach((a, i) => {
			ctx.setTransform(cell / 24, 0, 0, cell / 24, i * cell, 0);
			ctx.fill(new Path2D(a.querySelector("path").getAttribute("d")));
		});
		upload(ex, 1, ctx, 0, 0, 0, 0);
	}

	// ---- Per-frame ------------------------------------------------------

	function makeControls(i) {
		const frag = template.content.cloneNode(true);
		const remove = frag.querySelector(".remove");
		const stepper = frag.querySelector(".stepper");
		remove.dataset.index = stepper.dataset.index = i;
		for (const b of [remove, ...stepper.querySelectorAll("button")]) b.tabIndex = paused ? 0 : -1;
		bodyControls.append(frag);
		return { remove, stepper, output: stepper.querySelector("output"), x: NaN, y: NaN, r: NaN, mass: -1, shown: true };
	}

	function setPaused(p) {
		if (!p) endDrag();
		paused = p;
		root.classList.toggle("paused", p);
		springs.add.to = springs.body.to = p ? 1 : 0;
		springs.card.to = springs.lift.to = cardWanted() ? 1 : 0;
		springs.hint.to = hintWanted() ? 1 : 0;
		pauseBtn.setAttribute("aria-pressed", String(p));
		pauseBtn.setAttribute("aria-label", p ? "Resume simulation" : "Pause simulation");
		addBtn.tabIndex = p ? 0 : -1;
		for (const c of pool) {
			for (const b of [c.remove, ...c.stepper.querySelectorAll("button")]) b.tabIndex = p ? 0 : -1;
		}
		redraw(2);
	}

	// Glass shapes for this frame, compared with the last frame's so the
	// renderer is only told about changes. 7 floats per shape.
	const MAX_SHAPES = 8 + cardEls.length;
	let shapes = new Float32Array(MAX_SHAPES * 7);
	let lastShapes = new Float32Array(MAX_SHAPES * 7);
	let shapeCount = 0;
	let lastShapeCount = -1;
	// Pushes a w x h shape at (x, y) scaled by s about its center (or,
	// with originY = 1, its bottom edge). Off-screen shapes are dropped.
	function pushShape(x, y, w, h, radius, s, alpha, style, originY = 0.5) {
		if (alpha <= 0.002 || shapeCount >= MAX_SHAPES) return;
		const sw = w * s;
		const sh = h * s;
		x += (w - sw) / 2;
		y += (h - sh) * originY;
		if (y > layout.canvasH || y + sh < 0) return;
		const o = shapeCount++ * 7;
		shapes[o] = x;
		shapes[o + 1] = y;
		shapes[o + 2] = sw;
		shapes[o + 3] = sh;
		shapes[o + 4] = radius * s;
		shapes[o + 5] = alpha;
		shapes[o + 6] = style;
	}
	function flushShapes(ex) {
		let same = shapeCount === lastShapeCount;
		for (let i = 0; same && i < shapeCount * 7; i++) same = Math.abs(shapes[i] - lastShapes[i]) < 0.005;
		if (same) return;
		ex.glass_clear();
		for (let o = 0; o < shapeCount * 7; o += 7) {
			ex.glass_push(shapes[o], shapes[o + 1], shapes[o + 2], shapes[o + 3], shapes[o + 4], shapes[o + 5], shapes[o + 6]);
		}
		[shapes, lastShapes] = [lastShapes, shapes];
		lastShapeCount = shapeCount;
		redraw(1);
	}

	// Values last handed to the renderer, to skip unchanged calls.
	const sent = { heroY: NaN, heroAlpha: NaN, bodyAlpha: NaN, icons: iconLinks.map(() => [NaN, NaN]) };

	let dirty = true;
	let shownCard = null;
	let shownBody = null;
	let heroDom = false;

	function applyAnimations(ex) {
		const L = layout;
		const card = springs.card.x;
		const cardOpacity = clamp01(card);
		const cardScale = 0.96 + 0.04 * card;
		const cardY = (1 - card) * 14;
		setStyle(infoCard, "opacity", String(cardOpacity));
		setStyle(infoCard, "transform", `translateY(${cardY}px) scale(${cardScale})`);
		const cardVisible = cardOpacity > 0.002;
		if (cardVisible !== shownCard) {
			shownCard = cardVisible;
			infoCard.style.visibility = cardVisible ? "visible" : "hidden";
		}

		const add = springs.add.x;
		const addScale = (0.4 + 0.6 * add) * (1 - 0.12 * springs.pressAdd.x);
		setStyle(addBtn, "opacity", String(clamp01(add)));
		setStyle(addBtn, "transform", `scale(${addScale})`);
		setStyle(addBtn, "visibility", add > 0.002 ? "visible" : "hidden");
		const pauseScale = 1 - 0.12 * springs.pressPause.x;
		setStyle(pauseBtn, "transform", `scale(${pauseScale})`);

		const body = clamp01(springs.body.x);
		setStyle(bodyControls, "opacity", String(body));
		const bodyVisible = body > 0.002;
		if (bodyVisible !== shownBody) {
			shownBody = bodyVisible;
			bodyControls.style.visibility = bodyVisible ? "visible" : "hidden";
		}

		// Headline: the HTML copy keeps the hit areas in place (and shows
		// while scrolling); the renderer draws it otherwise.
		const lift = L.lift * springs.lift.x;
		const fade = heroFade();
		setStyle(main, "--hero-shift", `${lift}px`);
		setStyle(main, "--hero-fade", fade.toFixed(3));
		const dom = nativeMode && fade > 0;
		if (dom !== heroDom) {
			heroDom = dom;
			setClass("hero-dom", dom);
		}
		// Layout is in document coordinates; the renderer draws in viewport ones.
		const heroY = lift - scrollY;
		const heroAlpha = heroDom ? 0 : fade;
		// While the drawn headline is hidden (the page is scrolling, or it
		// has faded out), moving it would only make the sim redraw.
		const heroHidden = heroAlpha === 0 && sent.heroAlpha === 0;
		if (!heroHidden && (heroY !== sent.heroY || heroAlpha !== sent.heroAlpha)) {
			sent.heroY = heroY;
			sent.heroAlpha = heroAlpha;
			ex.ui_offset(0, 0, heroY);
			ex.ui_alpha?.(0, heroAlpha);
			redraw(1);
		}
		springs.icons.forEach((s, i) => {
			const scale = 1 + 0.15 * s.x;
			const alpha = (0.8 + 0.2 * clamp01(s.x)) * heroAlpha;
			const last = sent.icons[i];
			if ((alpha === 0 && last[1] === 0) || (scale === last[0] && alpha === last[1] && heroY === last[2])) return;
			last[0] = scale;
			last[1] = alpha;
			last[2] = heroY;
			const r = L.icons[i];
			const w = r.w * scale;
			const h = r.h * scale;
			ex.icon_set(i, r.x + (r.w - w) / 2, r.y + (r.h - h) / 2 + heroY, w, h, alpha);
			redraw(1);
		});
		if (body !== sent.bodyAlpha) {
			sent.bodyAlpha = body;
			ex.set_body_ui_alpha(body);
			redraw(1);
		}

		// Glass, back to front: panels (frosted), then the small controls
		// (clear). The renderer keeps that order per style.
		shapeCount = 0;
		pushShape(L.card.x, L.card.y + cardY, L.card.w, L.card.h, L.cardRadius, cardScale, cardOpacity, 1, 1);
		if (glassOn) applyShelf();
		pushShape(L.add.x, L.add.y, L.add.w, L.add.h, L.add.w / 2, addScale, clamp01(add), 0);
		pushShape(L.pause.x, L.pause.y, L.pause.w, L.pause.h, L.pause.w / 2, pauseScale, 1, 0);
		if (glassOn) {
			// The scroll pill bobs and fades out once the page scrolls or
			// the sim pauses. Its glass follows the bob (see startBob). The
			// bob holds still while the page scrolls, and while hidden.
			const h = clamp01(springs.hint.x);
			const shown = h > 0.002;
			const bobbing = shown && !nativeMode && !motion.matches;
			if (bobbing !== bobPlaying) {
				bobPlaying = bobbing;
				if (bobbing) bobAnim.play();
				else bobAnim.pause();
			}
			const bob = bobNow();
			const hintScale = 1 - 0.06 * springs.pressHint.x;
			const r = L.hint;
			setStyle(hint, "opacity", String(h));
			setStyle(hint, "visibility", shown ? "visible" : "hidden");
			setStyle(hint, "scale", hintScale === 1 ? "" : hintScale.toFixed(4));
			pushShape(r.x, r.y + bob - scrollY, r.w, r.h, r.h / 2, hintScale, h * glassMix(), 0);
		}
		flushShapes(ex);
	}

	// The shelf: each project card is frosted glass drawn where the card
	// sits at rest. The shelf scrolls natively and its reveal is a CSS
	// transition (.io-reveal); the glass only follows it here while the
	// page is at rest, and fades along with the reveal.
	function applyShelf() {
		const p = clamp01(springs.shelfReveal.x);
		for (const r of layout.reveal) r.p = p;
		const mix = glassMix();
		layout.cards.forEach((c, i) => {
			const hover = springs.cardHover[i].x;
			const scale = 1 - 0.02 * springs.cardPress[i].x;
			const lift = -2 * hover;
			setStyle(cardEls[i], "transform", hover === 0 && scale === 1 ? "" : `translateY(${lift}px) scale(${scale})`);
			const p = c.reveal ? c.reveal.p : 1;
			const y = c.y - scrollY + (c.reveal ? 48 * (1 - p) : 0) + lift;
			pushShape(c.x, y, c.w, c.h, c.radius, scale, p * mix, 1);
		});
	}

	// The pill's bob runs on the compositor (a Web Animation, so it costs
	// no style writes and keeps going if the main thread is busy). It's a
	// raised cosine sampled finely enough that linear steps match it, and
	// the glass reads the same animation clock, so the two move together.
	const BOB_MS = 2600;
	const bobAt = (t) => (-5 * (1 - Math.cos((2 * Math.PI * t) / BOB_MS))) / 2;
	let bobAnim = null;
	let bobPlaying = true;
	function startBob() {
		const frames = [];
		for (let i = 0; i <= 32; i++) frames.push({ translate: `0 ${bobAt((i / 32) * BOB_MS).toFixed(3)}px` });
		bobAnim = hint.animate(frames, { duration: BOB_MS, iterations: Infinity });
	}
	const bobNow = () => bobAt(Number(bobAnim.currentTime) % BOB_MS || 0);

	// Body controls only need work while visible, and only for bodies
	// that moved (when paused, that's at most the one being dragged).
	function syncBodyControls(ex) {
		const n = ex.body_count();
		while (pool.length < n) pool.push(makeControls(pool.length));
		for (let i = 0; i < pool.length; i++) {
			const c = pool[i];
			const shown = i < n;
			if (shown !== c.shown) {
				c.shown = shown;
				c.remove.hidden = c.stepper.hidden = !shown;
			}
			if (!shown) continue;
			const x = ex.body_x(i);
			const y = ex.body_y(i);
			const r = ex.body_radius(i);
			if (x !== c.x || y !== c.y || r !== c.r) {
				c.x = x;
				c.y = y;
				c.r = r;
				const o = r * 0.72 + CTL_GAP;
				c.remove.style.transform = `translate3d(${x + o}px, ${y - o}px, 0) translate(-50%, -50%)`;
				c.stepper.style.transform = `translate3d(${x}px, ${y + r + CTL_GAP + STEPPER_H / 2}px, 0) translate(-50%, -50%)`;
			}
			const mass = ex.body_mass(i);
			if (mass !== c.mass) {
				c.mass = mass;
				c.output.textContent = massFormat.format(Math.round(mass));
			}
		}
	}

	// Frames the sim must still draw even if nothing else moves.
	let pendingFrames = 2;
	let requestDraw;
	let scheduled = false;
	let animating = false;
	const redraw = (n) => {
		pendingFrames = Math.max(pendingFrames, n);
		requestDraw?.();
	};
	let pointerDown = false;
	let lastTime = 0;
	let frameNo = 0;
	let lastRendered = false;
	const stats = { rendered: 0, skipped: 0 };

	// ---- Native scrolling -----------------------------------------------
	// From the first touch, wheel, or scroll until the page has been
	// still for a moment, everything that moves with it scrolls natively
	// at the display's rate, rubber-band bounce included: the HTML
	// headline stands in for the drawn one, and the shelf and pill wear
	// CSS glass while the renderer's is off (it would trail the scroll by
	// a frame). Once still, the renderer's glass fades back in where they
	// are.
	const glassMix = () => clamp01(springs.glassMix.x);
	function enterNative() {
		if (!live || nativeMode) return;
		nativeMode = true;
		redraw(1);
		setClass("scroll-native", true);
		const g = springs.glassMix;
		g.x = g.to = g.v = 0;
		dirty = true;
		if (live && layout) applyAnimations(window.wasm_exports);
	}
	// The shelf's reveal is a CSS transition (.io-reveal). Settling may
	// measure, and measuring turns transitions off, which would snap
	// cards still rising, so stay native until the reveal has played out.
	const REVEAL_MS = 900 + Math.max(0, ...revealEls.map((el) => parseFloat(el.style.getPropertyValue("--i")) || 0)) * 60;
	let revealDoneAt = 0;
	function settleNative(now) {
		if (!nativeMode || touchActive || now - lastScrollEvent < NATIVE_SETTLE_MS || now - edgeWheelAt < EDGE_SETTLE_MS || now < revealDoneAt) return;
		if (scrollY < 0 || scrollY > layout.maxScroll + 1) return;
		nativeMode = false;
		setClass("scroll-native", false);
		springs.glassMix.to = 1;
		dirty = true;
		// Card hover is ignored while the page moves; pick it up where the
		// mouse came to rest.
		if (!coarse) cardEls.forEach((el, i) => (springs.cardHover[i].to = el.matches(":hover") ? 1 : 0));
		// Safari's toolbars come and go while the page scrolls, and with
		// them the safe area the fixed buttons sit against.
		if (coarse) scheduleMeasure();
	}

	// Re-measure once (not per frame) when the fixed controls may have
	// moved without a window resize: the safe-area insets change as iOS
	// Safari's toolbars collapse and expand, and pinch zoom moves the
	// visual viewport. Their drawn glass would otherwise stay behind.
	// On touch these fire constantly while the page scrolls (the
	// toolbars animate), and measuring forces layout and briefly turns off
	// the shelf's transforms, so wait until the page is still: settleNative
	// measures once then.
	let measureQueued = false;
	function scheduleMeasure() {
		if (measureQueued || !layout || nativeMode) return;
		measureQueued = true;
		requestAnimationFrame(() => {
			measureQueued = false;
			measure();
			redraw(2);
		});
	}
	const safeProbe = document.querySelector(".safe-probe");
	if (safeProbe && "ResizeObserver" in window) new ResizeObserver(scheduleMeasure).observe(safeProbe);
	window.visualViewport?.addEventListener("resize", scheduleMeasure, { passive: true });

	// Runs before each sim frame. Returning false
	// skips the sim's frame: no physics, no GL calls, last image stays.
	function beforeFrame() {
		const ex = window.wasm_exports;
		const now = performance.now();
		const interval = now - lastTime;
		const dt = Math.min(interval / 1000 || 0, 1 / 30);
		lastTime = now;
		frameNo++;

		// Scroll position: read once, before this frame writes anything.
		const sy = window.scrollY;
		if (sy !== scrollY) {
			scrollY = sy;
			onScrollMoved();
		}
		const revealTo = !shelf.classList.contains("io-reveal") || shelf.classList.contains("in-view") ? 1 : 0;
		if (revealTo !== springs.shelfReveal.to) {
			springs.shelfReveal.to = revealTo;
			if (revealTo) revealDoneAt = now + REVEAL_MS;
		}
		settleNative(now);

		const p = ex.is_paused() !== 0;
		if (p !== paused) setPaused(p);

		let moving = false;
		for (const s of SPRINGS) moving = step(s, dt) || moving;
		// The pill's glass follows its bob while both are shown.
		if (glassOn && !motion.matches && springs.hint.x > 0.002 && glassMix() > 0) moving = true;
		animating = moving;
		if (moving || dirty) {
			dirty = false;
			applyAnimations(ex);
		}

		// Decide whether the sim draws this frame.
		let render = true;
		if (pendingFrames > 0) pendingFrames--;
		else if (paused) render = pointerDown;
		// Touch scrolling: the renderer draws nothing that moves with the
		// page, so planets at half rate leave the phone's GPU to the scroll.
		else if (coarse && nativeMode) render = frameNo % 2 === 0;
		// Hero scrolled away and nothing touched: half rate is plenty for
		// planets drifting behind the shelf.
		else if (!nativeMode && !pointerDown && heroFade() === 0) render = frameNo % 2 === 0;

		if (render && lastRendered) checkBudget(now, interval);
		lastRendered = render;
		stats[render ? "rendered" : "skipped"]++;
		return render;
	}

	// Runs right after the sim's frame, so body controls track the
	// bodies it just moved.
	function afterFrame() {
		if (springs.body.x > 0.002) syncBodyControls(window.wasm_exports);
	}

	let rasterizeQueued = false;
	function relayout() {
		const ex = window.wasm_exports;
		rasterizeQueued = false;
		appliedScale = 0;
		applyScale();
		measure();
		rasterizeHeadline(ex);
		rasterizeIcons(ex);
		// A fresh upload resets the headline's offset: send it again.
		sent.heroY = sent.heroAlpha = NaN;
		for (const last of sent.icons) last[1] = NaN;
		redraw(2);
	}

	async function start() {
		const result = await window.physics;
		if (!result) throw Error("Could not load gravity simulation");
		const gl = canvas.getContext("webgl2", { depth: false, stencil: false, powerPreference: "low-power" });
		if (!gl) throw Error("WebGL2 unavailable");
		const world = result.instance.exports;
		world.init(canvas.clientWidth, canvas.clientHeight);
		world.advance(1 / 60);
		const ex = window.wasm_exports = { ...world, ...createRenderer(gl, world) };
		delete window.physics;
		await document.fonts.ready;
		root.classList.add("sim-live");
		relayout();
		live = true;
		let last = Date.now();
		let lost = false;
		function frame() {
			scheduled = false;
			if (lost || document.hidden) return;
			if (beforeFrame()) {
				const now = Date.now();
				if (!paused && !motion.matches) world.advance(Math.max(0, now - last) / 1000);
				last = now;
				ex.render();
				afterFrame();
			}
			if ((!paused && !motion.matches) || nativeMode || pointerDown || pendingFrames || dirty || animating) schedule();
		}
		function schedule() {
			if (!scheduled) {
				scheduled = true;
				requestAnimationFrame(frame);
			}
		}
		requestDraw = schedule;
		canvas.addEventListener("webglcontextlost", (event) => {
			event.preventDefault();
			lost = true;
			root.classList.remove("sim-live", "sim-ready", "sim-glass");
		});
		canvas.addEventListener("webglcontextrestored", () => {
			Object.assign(ex, createRenderer(gl, world));
			lost = false;
			root.classList.add("sim-live", "sim-ready", "sim-glass");
			relayout();
			lastShapeCount = -1;
			sent.bodyAlpha = NaN;
			redraw(2);
		});
		schedule();
		window.simStats = stats;
		// For debugging and the perf/visual checks: the render scale and
		// the glass shapes last sent to the renderer.
		Object.defineProperty(stats, "scale", { get: () => appliedScale, enumerable: true });
		stats.shapes = () => Array.from(lastShapes.subarray(0, Math.max(0, lastShapeCount) * 7));
		stats.budget = budget;
		// Give the renderer two frames to pick up the textures before
		// the canvas fades in over the HTML headline it replaces. From
		// then on it also draws the shelf's glass.
		requestAnimationFrame(() =>
			requestAnimationFrame(() => {
				startBob();
				glassOn = true;
				applyAnimations(window.wasm_exports);
				root.classList.add("sim-ready", "sim-glass");
				dirty = true;
			}),
		);
	}

	window.addEventListener("resize", () => {
		if (rasterizeQueued || !layout) return;
		rasterizeQueued = true;
		requestAnimationFrame(relayout);
	});

	pauseBtn.addEventListener("click", () => {
		window.wasm_exports?.set_paused(paused ? 0 : 1);
		setPaused(!paused);
	});
	addBtn.addEventListener("click", () => {
		window.wasm_exports?.add_body();
		redraw(2);
	});

	// Press feedback (the glass squishes slightly, then springs back).
	for (const [el, s] of [[pauseBtn, springs.pressPause], [addBtn, springs.pressAdd], [hint, springs.pressHint]]) {
		el.addEventListener("pointerdown", () => (s.to = 1));
		for (const type of ["pointerup", "pointerleave", "pointercancel"]) el.addEventListener(type, () => (s.to = 0));
	}
	iconLinks.forEach((a, i) => {
		a.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && (springs.icons[i].to = 1));
		a.addEventListener("pointerleave", () => (springs.icons[i].to = 0));
	});
	// Project cards: hover lifts, press squishes; the glass follows. Not
	// while the page scrolls under a resting mouse: that would move the
	// card from script mid-scroll.
	cardEls.forEach((el, i) => {
		el.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && !nativeMode && (springs.cardHover[i].to = 1));
		el.addEventListener("pointerleave", () => (springs.cardHover[i].to = springs.cardPress[i].to = 0));
		el.addEventListener("pointerdown", () => (springs.cardPress[i].to = 1));
		for (const type of ["pointerup", "pointercancel"]) el.addEventListener(type, () => (springs.cardPress[i].to = 0));
	});

	bodyControls.addEventListener("click", (e) => {
		const btn = e.target.closest("[data-action]");
		const ex = window.wasm_exports;
		if (!btn || !ex) return;
		const i = Number(btn.closest("[data-index]").dataset.index);
		if (btn.dataset.action === "remove") ex.remove_body(i);
		else ex.step_mass(i, btn.dataset.action === "heavier" ? 1 : -1);
		redraw(2);
	});

	// Clicking a control shouldn't steal focus from the canvas, or Space
	// (pause) would start activating whichever button was clicked last.
	document.querySelector(".sim-ui").addEventListener("mousedown", (e) => {
		if (e.target.closest("button")) e.preventDefault();
	});

	let drag = null;
	function endDrag() {
		if (drag === null) return;
		window.wasm_exports.pointer(0, 0, 2);
		drag = null;
		root.classList.remove("dragging");
	}
	function beginDrag(id, x, y) {
		const ex = window.wasm_exports;
		if (!paused || drag !== null || !ex?.grab_at(x, y)) return false;
		drag = id;
		ex.pointer(x, y, 0);
		root.classList.add("dragging");
		return true;
	}
	canvas.addEventListener("pointerdown", (e) => {
		if (e.pointerType !== "touch" && e.button === 0 && beginDrag(e.pointerId, e.clientX, e.clientY))
			canvas.setPointerCapture(e.pointerId);
	});
	canvas.addEventListener("pointermove", (e) => {
		if (e.pointerId === drag) window.wasm_exports.pointer(e.clientX, e.clientY, 1);
	});
	canvas.addEventListener("lostpointercapture", endDrag);
	canvas.addEventListener("touchstart", (e) => {
		const t = e.changedTouches[0];
		if (beginDrag("touch-" + t.identifier, t.clientX, t.clientY)) e.preventDefault();
	}, { passive: false });
	canvas.addEventListener("touchmove", (e) => {
		for (const t of e.changedTouches) {
			if (drag !== "touch-" + t.identifier) continue;
			e.preventDefault();
			window.wasm_exports.pointer(t.clientX, t.clientY, 1);
			redraw(2);
		}
	}, { passive: false });
	for (const type of ["touchend", "touchcancel"]) canvas.addEventListener(type, (e) => {
		for (const t of e.changedTouches) if (drag === "touch-" + t.identifier) endDrag();
	}, { passive: true });
	window.addEventListener("blur", () => {
		pointerDown = false;
		endDrag();
	});
	window.addEventListener("keydown", (e) => {
		if (e.code !== "Space" || e.repeat || e.altKey || e.metaKey || e.ctrlKey || !live) return;
		if (e.target !== canvas && e.target !== document.body) return;
		e.preventDefault();
		endDrag();
		pauseBtn.click();
	});

	// Input the sim may act on keeps it drawing (it skips idle frames).
	const wake = () => redraw(2);
	window.addEventListener("pointerdown", () => ((pointerDown = true), wake()), true);
	for (const type of ["pointerup", "pointercancel"]) window.addEventListener(type, () => ((pointerDown = false), wake()), true);
	window.addEventListener("pointermove", () => pointerDown && wake(), true);
	for (const type of ["keydown", "keyup", "focus", "blur"]) window.addEventListener(type, wake, true);
	document.addEventListener("visibilitychange", wake);

	motion.addEventListener("change", wake);
	for (const type of ["pointerover", "pointerout"]) window.addEventListener(type, wake, { passive: true });

	// Things that depend on the scroll position. Once the sim runs this
	// is called from the frame hook; before that (or without the sim)
	// from the scroll event.
	function onScrollMoved() {
		setClass("scrolled", scrollY > 40);
		const card = cardWanted() ? 1 : 0;
		if (springs.card.to !== card) springs.card.to = springs.lift.to = card;
		springs.hint.to = hintWanted() ? 1 : 0;
		dirty = true;
		if (!live) setStyle(main, "--hero-fade", heroFade().toFixed(3));
	}
	window.addEventListener(
		"scroll",
		() => {
			lastScrollEvent = performance.now();
			enterNative();
			if (!live) {
				scrollY = window.scrollY;
				onScrollMoved();
			}
		},
		{ passive: true },
	);
	window.addEventListener("resize", () => {
		viewportH = window.innerHeight;
		if (!live) onScrollMoved();
	});
	onScrollMoved();

	// Wheel and trackpad: hand over before the page moves. A wheel at the
	// top or bottom may only stretch the page (Chrome fires no scroll
	// events for that), so it counts as scrolling too.
	window.addEventListener(
		"wheel",
		(e) => {
			lastScrollEvent = performance.now();
			// scrollY is the last frame's: reading it here could force layout.
			if ((e.deltaY < 0 && scrollY <= 0) || (e.deltaY > 0 && layout && scrollY >= layout.maxScroll - 1)) edgeWheelAt = lastScrollEvent;
			enterNative();
		},
		{ capture: true, passive: true },
	);

	// Touch: hand the shelf and headline to native scrolling before the
	// page moves, and keep them there until fingers lift and it settles.
	window.addEventListener(
		"touchstart",
		(e) => {
			touchActive = e.touches.length > 0;
			if (!(paused && e.target === canvas)) enterNative();
		},
		{ capture: true, passive: true },
	);
	for (const type of ["touchend", "touchcancel"]) {
		window.addEventListener(
			type,
			(e) => {
				touchActive = e.touches.length > 0;
				lastScrollEvent = Math.max(lastScrollEvent, performance.now());
			},
			{ capture: true, passive: true },
		);
	}
	return start();
}
