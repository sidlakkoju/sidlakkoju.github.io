import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const module = await WebAssembly.compile(await readFile(new URL("../public/sim/physics.wasm", import.meta.url)));

async function simulation() {
	const { exports: world } = await WebAssembly.instantiate(module);
	world.init(800, 600);
	return world;
}

test("an orbit keeps its center on resize and survives a long frame", async () => {
	const world = await simulation();
	assert.equal(world.body_count(), 3);
	for (let i = 0; i < 180; i++) world.advance(1 / 60);
	world.advance(30);
	world.resize(390, 844);
	const mean = f => (f(0) + f(1) + f(2)) / 3;
	assert.ok(Math.abs(mean(world.body_x) - 195) < 0.01);
	assert.ok(Math.abs(mean(world.body_y) - 422) < 0.01);
});

test("paused bodies and velocity handles remain individually draggable", async () => {
	const world = await simulation();
	const x = world.body_x(0), y = world.body_y(0);
	assert.equal(world.grab_at(x, y), 0);
	world.set_paused(1);
	assert.equal(world.grab_at(x, y), 1);
	world.pointer(x + 5, y, 0);
	world.pointer(x + 55, y + 20, 1);
	world.pointer(0, 0, 2);
	assert.equal(world.body_x(0), x + 50);
	assert.equal(world.body_y(0), y + 20);
	world.pointer(world.tip_x(0), world.tip_y(0), 0);
	world.pointer(220, 100, 1);
	assert.equal(world.tip_x(0), 220);
	assert.equal(world.tip_y(0), 100);
	world.remove_body(0);
	world.pointer(0, 0, 1);
	assert.equal(world.body_count(), 2);
	assert.notEqual(world.tip_x(0), 0);
});

test("adding, editing and colliding planets keeps positions and masses finite", async () => {
	const world = await simulation();
	world.set_paused(1);
	world.add_body();
	assert.equal(world.body_count(), 4);
	world.step_mass(3, 1);
	assert.equal(world.body_mass(3), 11000);
	for (let i = 0; i < 12; i++) world.step_mass(3, -1);
	assert.equal(world.body_mass(3), 100);
	assert.ok(world.body_radius(3) > 0);
	world.pointer(world.body_x(0), world.body_y(0), 0);
	world.pointer(world.body_x(1), world.body_y(1), 1);
	assert.equal(world.body_x(0), world.body_x(1));
	world.pointer(0, 0, 2);
	world.set_paused(0);
	world.advance(1 / 60);
	for (let i = 0; i < world.body_count(); i++) {
		assert.ok(Number.isFinite(world.body_x(i)) && Number.isFinite(world.body_y(i)));
	}
	assert.notEqual(world.body_x(0), world.body_x(1));
});
