export function unpackMesh(buffer) {
  const [vertices, indices] = new Uint32Array(buffer, 0, 2)
  const result = new ArrayBuffer(8 + vertices * 16 + indices * 4)
  new Uint32Array(result, 0, 2).set([vertices, indices])
  const planes = new Uint8Array(buffer, 8, vertices * 16)
  const words = new Uint16Array(result, 8, vertices * 8)
  for (let field = 0; field < 8; field++) {
    let cursor = field * 2 * vertices
    let previous = 0
    for (let i = field; i < words.length; i += 8, cursor++) {
      previous += planes[cursor] | planes[cursor + vertices] << 8
      words[i] = previous
    }
  }
  const deltas = new Int16Array(buffer, 8 + planes.length)
  const triangles = new Uint32Array(result, 8 + planes.length)
  let index = 0
  for (let i = 0; i < indices; i++) triangles[i] = index += deltas[i]
  return result
}
