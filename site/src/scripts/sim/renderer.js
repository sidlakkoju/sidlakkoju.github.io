import planetSource from "./shaders/planet.glsl?raw";
import glassSource from "./shaders/glass.glsl?raw";
import blurSource from "./shaders/blur.glsl?raw";
import downsampleSource from "./shaders/downsample.glsl?raw";
import differenceSource from "./shaders/difference.glsl?raw";

const vertexSource = `#version 100
attribute vec4 rect, tint, shape;
uniform vec2 viewport;
varying vec2 v_pos, v_uv;
varying vec4 v_color, v_shape;
void main(){
  v_pos=rect.xy;
  v_uv=rect.zw;
  v_color=tint;
  v_shape=shape;
  gl_Position=vec4(rect.xy/viewport*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;
const spriteSource = `#version 100
precision mediump float;
uniform sampler2D Texture;
varying vec2 v_uv;
varying vec4 v_color;
void main(){gl_FragColor=texture2D(Texture,v_uv)*v_color;}`;

export function createRenderer(gl, world) {
	const compile = (type, source) => {
		const shader = gl.createShader(type);
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		return shader;
	};
	const vertex = compile(gl.VERTEX_SHADER, vertexSource);
	function program(source) {
		const fragment = compile(gl.FRAGMENT_SHADER, source);
		const id = gl.createProgram();
		gl.attachShader(id, vertex);
		gl.attachShader(id, fragment);
		gl.bindAttribLocation(id, 0, "rect");
		gl.bindAttribLocation(id, 1, "tint");
		gl.bindAttribLocation(id, 2, "shape");
		gl.linkProgram(id);
		gl.deleteShader(fragment);
		return { id };
	}
	const planets = program(planetSource);
	const glass = program(glassSource);
	const blur = program(blurSource);
	const downsample = program(downsampleSource);
	const difference = program(differenceSource);
	const sprite = program(spriteSource);
	gl.deleteShader(vertex);
	for (const p of [planets, glass, blur, downsample, difference, sprite]) {
		if (!gl.getProgramParameter(p.id, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p.id));
		const count = gl.getProgramParameter(p.id, gl.ACTIVE_UNIFORMS);
		for (let i = 0; i < count; i++) {
			const { name } = gl.getActiveUniform(p.id, i);
			p[name] = gl.getUniformLocation(p.id, name);
		}
	}
	gl.useProgram(planets.id);
	gl.uniform1i(planets.IconTex, 1);
	gl.useProgram(glass.id);
	gl.uniform1i(glass.BlurTex, 1);
	gl.clearColor(0, 0, 0, 1);

	function bind(texture, unit = 0) {
		gl.activeTexture(gl.TEXTURE0 + unit);
		gl.bindTexture(gl.TEXTURE_2D, texture);
	}
	function texture(pixel) {
		const tex = gl.createTexture();
		bind(tex);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		if (pixel) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
		return tex;
	}
	const black = texture(new Uint8Array(4));
	const white = texture(new Uint8Array(4).fill(255));
	const hero = texture(), icons = texture();
	const title = new Float32Array(4);
	const slots = Array.from({ length: 5 }, () => new Float32Array(4));
	const opacity = new Float32Array(slots.length);
	const firstOpacities = opacity.subarray(0, 4);
	let titleY = 0, alpha = 1, controls = 0, cells = 0;
	let width, height, scale, targets;
	const panels = [];
	let panelCount = 0;

	const stride = 12;
	let vertices = new Float32Array(2048 * stride);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, vertices.byteLength, gl.DYNAMIC_DRAW);
	for (let i = 0; i < 3; i++) {
		gl.enableVertexAttribArray(i);
		gl.vertexAttribPointer(i, 4, gl.FLOAT, false, stride * 4, i * 16);
	}
	let cursor = 0;
	function point(x, y, u, v, r, g, b, a, cx, cy, w, h) {
		if (cursor === vertices.length) {
			const larger = new Float32Array(vertices.length * 2);
			larger.set(vertices);
			vertices = larger;
			gl.bufferData(gl.ARRAY_BUFFER, vertices.byteLength, gl.DYNAMIC_DRAW);
		}
		vertices[cursor++] = x; vertices[cursor++] = y;
		vertices[cursor++] = u; vertices[cursor++] = v;
		vertices[cursor++] = r; vertices[cursor++] = g;
		vertices[cursor++] = b; vertices[cursor++] = a;
		vertices[cursor++] = cx; vertices[cursor++] = cy;
		vertices[cursor++] = w; vertices[cursor++] = h;
	}
	function quad(x, y, w, h, u, v, s, t, r, g, b, a, cx = 0, cy = 0, rx = 0, ry = 0) {
		point(x, y, u, v, r, g, b, a, cx, cy, rx, ry);
		point(x+w, y, s, v, r, g, b, a, cx, cy, rx, ry);
		point(x+w, y+h, s, t, r, g, b, a, cx, cy, rx, ry);
		point(x, y, u, v, r, g, b, a, cx, cy, rx, ry);
		point(x+w, y+h, s, t, r, g, b, a, cx, cy, rx, ry);
		point(x, y+h, u, t, r, g, b, a, cx, cy, rx, ry);
	}
	function arrow(x, y, tx, ty) {
		const mark = (x, y, a) => point(x, y, 0, 0, 1, 1, 1, a, 0, 0, 0, 0);
		const dx = tx-x, dy = ty-y, length = Math.hypot(dx, dy);
		if (length >= 2) {
			const nx = -dy/length, ny = dx/length, hx = tx-11*ny, hy = ty+11*nx;
			const a = 216/255;
			mark(x+nx,y+ny,a); mark(x-nx,y-ny,a); mark(hx+nx,hy+ny,a);
			mark(hx+nx,hy+ny,a); mark(x-nx,y-ny,a); mark(hx-nx,hy-ny,a);
			mark(tx,ty,a); mark(hx+6*nx,hy+6*ny,a); mark(hx-6*nx,hy-6*ny,a);
		}
		let c = 1, s = 0;
		for (let i = 1; i <= 48; i++) {
			const t = i*Math.PI/24, u = Math.cos(t), v = Math.sin(t);
			const a = 35/255, b = 229/255;
			mark(tx,ty,a); mark(tx+14*c,ty+14*s,a); mark(tx+14*u,ty+14*v,a);
			mark(tx+14*c,ty+14*s,b); mark(tx+15.5*c,ty+15.5*s,b); mark(tx+14*u,ty+14*v,b);
			mark(tx+14*u,ty+14*v,b); mark(tx+15.5*c,ty+15.5*s,b); mark(tx+15.5*u,ty+15.5*v,b);
			c = u; s = v;
		}
	}
	function pane(x, y, w, h, radius, opacity, frosted) {
		const r = Math.min(radius, w/2, h/2);
		quad(x-1, y-1, w+2, h+2, r, opacity, r, opacity,
			(frosted ? 255 : 81)/255, (frosted ? 140 : 12)/255, 40/255, (frosted ? 175 : 127)/255,
			x+w/2, y+h/2, w/2, h/2);
	}
	const touches = (p, x, y, w, h) => {
		const margin = Math.max(24, p[4]+18) + 28;
		return x+w >= p[0]-margin && x <= p[0]+p[2]+margin && y+h >= p[1]-margin && y <= p[1]+p[3]+margin;
	};
	function needsBackdrop(n) {
		if (controls > 0.001 || world.is_paused()) return true;
		for (let i = 0; i < panelCount; i++) {
			const p = panels[i];
			if (alpha > 0 && touches(p, title[0], title[1], title[2], title[3])) return true;
			for (let j = 0; j < slots.length; j++) {
				const icon = slots[j];
				if (opacity[j] && touches(p, icon[0], icon[1], icon[2], icon[3])) return true;
			}
			for (let j = 0; j < n; j++) {
				const r = world.body_radius(j) + 1;
				if (touches(p, world.body_x(j)-r, world.body_y(j)-r, 2*r, 2*r)) return true;
			}
		}
		return false;
	}

	function target(w, h) {
		const tex = texture(), fb = gl.createFramebuffer();
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
		gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
		return { tex, fb, w, h };
	}
	function use(p) {
		gl.useProgram(p.id);
		gl.uniform2f(p.viewport, width, height);
	}
	function draw(from, end) {
		if (end > from) gl.drawArrays(gl.TRIANGLES, from, end-from);
	}
	function pass(p, src, dst, x, y) {
		gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
		gl.viewport(0, 0, dst.w, dst.h);
		use(p);
		gl.uniform2f(p.Step ?? p.Texel, x, y);
		bind(src.tex);
		draw(0, 6);
	}
	function render() {
		const count = world.body_count();
		const backing = needsBackdrop(count);
		const floor = v => Math.floor(v * 255)/255;
		cursor = 0;
		if (backing) quad(0, 0, width, height, 0, 1, 1, 0, 1, 1, 1, 1);
		const first = cursor / stride;
		for (let i = 0; i < count; i++) {
			const x = world.body_x(i), y = world.body_y(i), r = world.body_radius(i), color = world.body_color(i);
			quad(x-r-1, y-r-1, 2*r+2, 2*r+2, 0, 0, 0, 0, (color >> 16)/255, ((color >> 8)&255)/255, (color&255)/255, 1, x, y, r);
		}
		const headline = cursor / stride;
		if (alpha > 0) quad(title[0], title[1], title[2], title[3], 0, 0, 1, 1, 1, 1, 1, floor(alpha));
		const social = cursor / stride;
		for (let i = 0; i < slots.length; i++) {
			const rect = slots[i];
			if (opacity[i] > 0) quad(rect[0], rect[1], rect[2], rect[3], i/cells, 0, (i+1)/cells, 1, 1, 1, 1, floor(opacity[i]));
		}
		const arrows = cursor / stride;
		if (world.is_paused()) {
			for (let i = 0; i < count; i++) arrow(world.body_x(i), world.body_y(i), world.tip_x(i), world.tip_y(i));
		}
		const ui = cursor / stride;
		for (let i = 0; i < panelCount; i++) if (panels[i][6]) pane(...panels[i]);
		if (controls > 0.001) {
			for (let i = 0; i < count; i++) {
				const x = world.body_x(i), y = world.body_y(i), r = world.body_radius(i), gap = r*.72+14;
				pane(x+gap-14, y-gap-14, 28, 28, 14, controls, 0);
				pane(x-58, y+r+14, 116, 32, 16, controls, 0);
			}
		}
		for (let i = 0; i < panelCount; i++) if (!panels[i][6]) pane(...panels[i]);
		gl.bufferSubData(gl.ARRAY_BUFFER, 0, vertices, 0, cursor);

		function scene(fb, w, h) {
			gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
			gl.viewport(0, 0, w, h);
			gl.clear(gl.COLOR_BUFFER_BIT);
			gl.enable(gl.BLEND);
			gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
			use(planets);
			bind(hero); bind(icons, 1);
			gl.uniform4fv(planets.HeroRect, title);
			gl.uniform4fv(planets.Icon0, slots[0]);
			gl.uniform4fv(planets.Icon1, slots[1]);
			gl.uniform4fv(planets.Icon2, slots[2]);
			gl.uniform4fv(planets.Icon3, slots[3]);
			gl.uniform4fv(planets.Icon4, slots[4]);
			gl.uniform4fv(planets.IconAlpha, firstOpacities);
			gl.uniform4f(planets.Params, w/width, alpha, cells, opacity[4]);
			draw(first, headline);
			if (social > headline) {
				use(difference);
				gl.blendFuncSeparate(gl.ONE_MINUS_DST_COLOR, gl.ONE_MINUS_SRC_COLOR, gl.ZERO, gl.ONE);
				draw(headline, social);
				gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
			}
			use(sprite);
			bind(icons);
			draw(social, arrows);
			if (ui > arrows) {
				bind(white);
				draw(arrows, ui);
			}
		}

		if (backing) {
			if (!targets) {
				const w = Math.max(1, width >> 1), h = Math.max(1, height >> 1);
				targets = [target(width, height), target(w, h), target(w, h)];
			}
			const [full, a, b] = targets;
			scene(full.fb, width, height);
			gl.disable(gl.BLEND);
			pass(downsample, full, a, .5/width, .5/height);
			for (let pair = 0; pair < 2; pair++) {
				pass(blur, a, b, 1/a.w, 0);
				pass(blur, b, a, 1/a.w, 0);
			}
		}
		scene(null, gl.canvas.width, gl.canvas.height);
		if (ui === cursor / stride) return;
		use(glass);
		bind(backing ? targets[0].tex : black);
		bind(backing ? targets[1].tex : black, 1);
		gl.uniform4f(glass.Screen, width, height, scale, 0);
		draw(ui, cursor / stride);
	}

	return {
		render,
		resize(w, h, dpr) {
			if (targets && (width !== w || height !== h)) {
				for (const t of targets) {
					gl.deleteTexture(t.tex);
					gl.deleteFramebuffer(t.fb);
				}
				targets = null;
			}
			width = w; height = h; scale = dpr;
			world.resize(w, h);
		},
		ui_upload(slot, canvas, x, y, w, h) {
			bind(slot ? icons : hero);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
			if (slot) cells = canvas.width / canvas.height;
			else {
				titleY = y;
				title.set([x, y, w, h]);
			}
		},
		ui_offset(slot, dx, dy) { title[1] = titleY + dy; },
		ui_alpha(slot, value) { alpha = value; },
		icon_set(i, x, y, w, h, value) {
			const rect = slots[i];
			rect[0] = x; rect[1] = y; rect[2] = w; rect[3] = h;
			opacity[i] = value;
		},
		glass_clear() { panelCount = 0; },
		glass_push(x, y, w, h, radius, value, style) {
			const p = panels[panelCount] ??= [];
			p[0] = x; p[1] = y; p[2] = w; p[3] = h; p[4] = radius; p[5] = value; p[6] = style;
			panelCount++;
		},
		set_body_ui_alpha(value) { controls = value; },
	};
}
