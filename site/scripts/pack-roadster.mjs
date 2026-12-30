import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { gzipSync, gunzipSync } from "node:zlib";
import { unpackMesh } from "../src/scripts/roadster/mesh.js";

export async function packRoadster(dir) {
	const assets = new URL("roadster-racing/assets/", dir);
	const source = gunzipSync(await readFile(new URL("roadster.mesh.gz", assets)));
	const vertices = source.readUInt32LE(0);
	const indices = source.readUInt32LE(4);
	const packed = new ArrayBuffer(8 + vertices * 16 + indices * 2);
	new Uint32Array(packed, 0, 2).set([vertices, indices]);
	const planes = new Uint8Array(packed, 8, vertices * 16);
	for (let field = 0; field < 8; field++) {
		let cursor = field * 2 * vertices;
		let previous = 0;
		for (let i = 0; i < vertices; i++, cursor++) {
			const value = source.readUInt16LE(8 + 16 * i + field * 2);
			const delta = value - previous;
			planes[cursor] = delta;
			planes[cursor + vertices] = delta >> 8;
			previous = value;
		}
	}
	const deltas = new Int16Array(packed, 8 + planes.length);
	let index = 0;
	for (let i = 0; i < indices; i++) {
		const value = source.readUInt32LE(8 + planes.length + i * 4);
		deltas[i] = value - index;
		index = value;
	}
	assert.ok(source.equals(Buffer.from(unpackMesh(packed))), "Roadster mesh must round-trip exactly");
	const compressed = gzipSync(new Uint8Array(packed), { level: 9 });
	await writeFile(new URL("roadster.delta.gz", assets), compressed);
	console.log(`Roadster mesh round trip verified (${source.length} bytes, ${compressed.length} compressed)`);
}
