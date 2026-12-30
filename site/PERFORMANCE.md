# Site performance

Astro produces static HTML. The production build inlines each page's entry module and its static imports. It leaves dynamic imports as separate files so QR generation, PeerJS, installer detection and the homepage fallback only load when needed. Keep the original public paths available for bookmarks and cached HTML.

## Checks

Run from `site/` with Node 22.12 or newer.

```sh
npm ci
npm run build
node scripts/check-roadster.mjs
node scripts/check-installers.mjs
node --test scripts/*.test.mjs
```

To also check the separately deployable Roadster build, run `ROADSTER_PAGES=1 npm run build` and `ROADSTER_PAGES=1 node scripts/check-roadster.mjs`. Run the ordinary build again for GitHub Pages. The checks cover linked assets, installer URLs, redirects, SEO and the WebAssembly API. The native scroll checks in the repository guide still apply to changes to the simulation.

## Homepage

Rust owns the bodies, collisions and input state. The native application uses macroquad. The browser imports the same fragment shaders as text and draws through WebGL2. The normal orbit can skip the offscreen scene, downsampling and blur if no content can refract through a pane. The four blur passes sample horizontally to match the original renderer's effective uniforms. When changing the renderer, compare the paused controls, the shelf and a moving planet behind glass as well as the initial orbit.

After editing Rust, rebuild `public/sim/physics.wasm` with the Cargo and Binaryen commands in the deployment workflow. The old WebAssembly and macroquad loader remain available to earlier page versions.

## Assets

- The Roadster build repacks the original mesh by separating the high and low bytes of each vertex field's deltas and storing signed 16-bit index deltas. Every build decodes the result and checks it against the original bytes. Keep the model and its matching artwork together. For the two AVIF textures, use Sharp on the corresponding WebP at the original dimensions with quality 82, effort 5 and 4:4:4 chroma.
- Run `python3 scripts/subset-fonts.py` with fontTools and Brotli installed to regenerate the font subsets. Retain the original bounding boxes and font metrics. In particular, the advance width affects intrinsic form widths. Party Games keeps its full font fallback for player input.
- The Photos Swipe demo stays generated upstream. The production build minifies a copy and gates only speculative video warming on user activation. After refreshing the upstream bundle, check the preview window in `scripts/static-pages.mjs` against the new generator, then verify a video card plays both standalone and in the embedded demo.
- GitHub Pages controls the HTTP cache policy and transport compression. Compare cold loads under the same throttling and compression settings. Record requests as well as transfer size, and count inline CSS and JS within the HTML.
