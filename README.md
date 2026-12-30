# Site performance measurements

Compared [main at ba4c206](https://github.com/sidlakkoju/sidlakkoju.github.io/commit/ba4c206) after TestFlight PR #59 with [the optimized build](https://github.com/sidlakkoju/sidlakkoju.github.io/commit/6399762100d3aece2e4a739f4efca529ddf56afc). Values read **before → after**. Each metric uses the median of three runs per device and build. [Individual run summaries](metrics.json) include the network breakdown and runtime samples. [Pixel comparisons](pixels.txt) cover the synchronized views and settled states.

## What changed

- The homepage keeps Rust for the physics and shares the original fragment shaders with a small WebGL renderer. The browser module went from 352,776 to 23,704 uncompressed bytes. Rendering can skip the scene copy and five filtering passes when glass has nothing behind it. Pausing at rest stops draws.
- The Roadster model decodes to exactly the same 3,789,148 bytes. Its gzip transfer payload fell from 1,403,344 to 532,674 bytes on the measurement machine. AVIF textures retain their original dimensions and WebP fallbacks. Gallery stills, phone imagery, posters and films load as their sections approach.
- Static page scripts ship inside the document. QR generation, networking and installer detection remain on demand. Fleety reuses the server-rendered charts and waits for the screenshot section. The Photos Swipe demo defers speculative video downloads until interaction. Party Games retains fallback fonts for player names.

## How to read the numbers

Lighthouse 13.9.1 used cold production builds on the same loopback server with gzip for text and WebAssembly. Mobile used the 412 × 823 preset with DPR 1.75, 150 ms RTT, 1,638.4 kb/s and a 4× CPU slowdown. Desktop used the 1350 × 940 preset with 40 ms RTT, 10,240 kb/s and 1× CPU. Chromium 156 ran headless and muted on Linux with NVIDIA hardware acceleration. Lighthouse simulated the network. These are controlled lab results. Real network latency, device performance and GitHub Pages compression can differ.

Separate interaction trials used 1440 × 900 desktop and 390 × 844 touch at DPR 2 with 4× CPU throttling on mobile. Each fresh browser waited for load and WebGL readiness, then sampled approximately 2.3 seconds around one input. The inputs were Projects, the racing reveal, Install, Download, Participant, Keep and the 404 home link with navigation suppressed. The old Phone Racer URL redirects to Roadster. Its figures include that document. The separate game at `/roadster-racing/play/` is hosted outside this repository.

**Lab INP** uses web-vitals and Event Timing for one scripted interaction, with first-input timing as a fallback. A field INP percentile requires data from actual visits. Frame intervals come from requestAnimationFrame on a 60 Hz headless compositor. Each trial samples memory five times and takes the peak. JS heap is CDP used heap. Renderer and GPU columns are Linux proportional set size across each process type, in MiB. GPU process memory includes driver overhead and excludes dedicated VRAM. CPU measures main-thread task milliseconds per second of wall time. OS sharing, GC, demo card selection and scheduler timing contribute noise.

HTTP transfer includes response headers. Images, fonts, media, WebAssembly and mesh use observed transfer bytes. JS and CSS estimates combine separate HTTP requests with gzip sizes for inline code compressed in isolation. HTML already contains that inline code. Do not add the estimates to total transfer. All CSS was inline in both builds. `metrics.json` also separates external scripts and inline code. Small differences between component medians and the total can occur.

## Mobile

| Route | Lighthouse | LCP ms | TBT ms | Lab INP ms | CLS | Bytes | Requests | Transfer Δ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` | 100 → 100 | 752 → 799 | 62 → 10 | 40 → 40 | 0 → 0 | 186,283 → 39,307 | 8 → 5 | -78.9% |
| `/roadster-racing/` | 86 → 97 | 3,226 → 1,650 | 210 → 184 | 32 → 32 | 0 → 0 | 2,933,535 → 771,362 | 16 → 6 | -73.7% |
| `/photos-swipe/` | 100 → 100 | 976 → 901 | 17 → 74 | 64 → 64 | 0 → 0 | 44,159 → 40,939 | 7 → 3 | -7.3% |
| `/fleety/` | 100 → 100 | 816 → 759 | 8 → 2 | 24 → 24 | 4.9e-05 → 4.9e-05 | 199,080 → 35,098 | 7 → 2 | -82.4% |
| `/party-games/` | 100 → 100 | 601 → 604 | 0 → 0 | 16 → 16 | 0.003883 → 0 | 86,665 → 48,349 | 5 → 3 | -44.2% |
| `/photos-swipe/demo/` | 100 → 100 | 1,480 → 1,351 | 50 → 57 | 48 → 40 | 0 → 0 | 338,356 → 95,132 | 8 → 6 | -71.9% |
| `/404.html` | 100 → 100 | 601 → 623 | 6 → 29 | 24 → 24 | 0 → 0 | 6,423 → 5,610 | 3 → 1 | -12.7% |
| `/phone-racer/` | 89 → 96 | 3,452 → 1,801 | 161 → 210 | 32 → 32 | 0 → 0 | 2,934,214 → 772,041 | 17 → 7 | -73.7% |

### Resource bytes

| Page | HTML | JS est. | CSS est. | Images | Fonts | Wasm | Mesh | Media |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Homepage | 21,202 → 22,157 | 25,070 → 13,949 | 4,344 → 4,347 | 6,078 → 6,078 | 0 → 0 | 146,866 → 11,072 | 0 → 0 | 0 → 0 |
| Roadster Racing | 24,331 → 41,785 | 18,119 → 17,487 | 5,334 → 5,407 | 1,390,707 → 168,791 | 97,101 → 27,903 | 0 → 0 | 1,403,554 → 532,883 | 0 → 0 |
| Photos Swipe | 23,442 → 26,128 | 7,770 → 6,311 | 8,428 → 8,418 | 16,745 → 14,811 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| Fleety | 24,225 → 32,344 | 8,749 → 8,219 | 5,507 → 5,507 | 166,106 → 2,754 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| Party Games | 5,829 → 11,681 | 16,296 → 5,851 | 3,871 → 3,934 | 0 → 0 | 64,540 → 36,668 | 0 → 0 | 0 → 0 | 0 → 0 |
| Photos Swipe demo | 778 → 778 | 106,011 → 90,916 | 199 → 199 | 4,224 → 3,438 | 0 → 0 | 0 → 0 | 0 → 0 | 227,343 → 0 |
| 404 | 3,218 → 5,610 | 3,205 → 2,548 | 2,141 → 2,141 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| Phone Racer redirect | 25,010 → 42,464 | 18,339 → 17,707 | 5,334 → 5,407 | 1,390,707 → 168,791 | 97,101 → 27,903 | 0 → 0 | 1,403,554 → 532,883 | 0 → 0 |

### During motion and input

| Page | JS heap MiB | Renderer MiB | GPU process MiB | CPU ms/s | Frame p50 ms | Frame p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Homepage | 4.25 → 3.62 | 71.23 → 58.22 | 154.49 → 135.56 | 68.09 → 52.31 | 16.7 → 16.7 | 16.7 → 16.8 |
| Roadster Racing | 4.65 → 4.38 | 100.84 → 95.11 | 169.12 → 167.17 | 64.33 → 54.11 | 16.7 → 16.7 | 16.7 → 16.8 |
| Photos Swipe | 2.64 → 2.66 | 57.8 → 62.59 | 156.01 → 151.29 | 49.41 → 48.17 | 16.7 → 16.7 | 16.8 → 16.8 |
| Fleety | 2.53 → 2.29 | 55.37 → 50.79 | 123.65 → 123.72 | 30.94 → 34.42 | 16.7 → 16.7 | 16.7 → 16.7 |
| Party Games | 2.34 → 2.27 | 38.38 → 38.46 | 122.92 → 123.09 | 21.16 → 19.62 | 16.7 → 16.7 | 16.8 → 16.7 |
| Photos Swipe demo | 3.42 → 3.4 | 66.98 → 66.36 | 136.01 → 132.57 | 53.6 → 52.48 | 16.7 → 16.7 | 16.7 → 16.7 |
| 404 | 3.04 → 2.96 | 46.97 → 45.75 | 130.83 → 131.24 | 9.39 → 9 | 16.7 → 16.7 | 16.8 → 16.7 |
| Phone Racer redirect | 5.05 → 4.91 | 101.93 → 99.25 | 169.67 → 166.8 | 64.95 → 49.61 | 16.7 → 16.7 | 16.8 → 16.7 |

## Desktop

| Route | Lighthouse | LCP ms | TBT ms | Lab INP ms | CLS | Bytes | Requests | Transfer Δ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` | 100 → 100 | 214 → 217 | 0 → 0 | 40 → 24 | 0 → 0 | 183,957 → 36,981 | 8 → 5 | -79.9% |
| `/roadster-racing/` | 91 → 100 | 1,722 → 441 | 125 → 38 | 32 → 24 | 0 → 0 | 3,300,030 → 901,280 | 16 → 6 | -72.7% |
| `/photos-swipe/` | 100 → 100 | 281 → 261 | 0 → 0 | 48 → 48 | 0.015474 → 0 | 381,855 → 135,550 | 15 → 10 | -64.5% |
| `/fleety/` | 100 → 100 | 221 → 222 | 0 → 0 | 16 → 16 | 0 → 0 | 166,610 → 34,066 | 9 → 2 | -79.6% |
| `/party-games/` | 100 → 100 | 170 → 165 | 0 → 0 | 16 → 24 | 0.001983 → 0 | 86,665 → 48,349 | 5 → 3 | -44.2% |
| `/photos-swipe/demo/` | 100 → 100 | 348 → 323 | 0 → 0 | 24 → 24 | 0 → 0 | 338,414 → 95,991 | 8 → 7 | -71.6% |
| `/404.html` | 100 → 100 | 165 → 167 | 0 → 0 | 16 → 16 | 0 → 0 | 6,423 → 5,610 | 3 → 1 | -12.7% |
| `/phone-racer/` | 89 → 100 | 1,763 → 481 | 153 → 39 | 32 → 24 | 0 → 0 | 3,300,709 → 901,959 | 17 → 7 | -72.7% |

### Resource bytes

| Page | HTML | JS est. | CSS est. | Images | Fonts | Wasm | Mesh | Media |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Homepage | 21,202 → 22,157 | 25,070 → 13,949 | 4,344 → 4,347 | 3,752 → 3,752 | 0 → 0 | 146,866 → 11,072 | 0 → 0 | 0 → 0 |
| Roadster Racing | 24,331 → 41,785 | 18,119 → 17,487 | 5,334 → 5,407 | 1,757,202 → 298,709 | 97,101 → 27,903 | 0 → 0 | 1,403,554 → 532,883 | 0 → 0 |
| Photos Swipe | 24,220 → 26,906 | 113,781 → 97,227 | 8,627 → 8,617 | 20,309 → 17,728 | 0 → 0 | 0 → 0 | 0 → 0 | 227,343 → 0 |
| Fleety | 24,225 → 32,344 | 8,749 → 8,219 | 5,507 → 5,507 | 133,636 → 1,722 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| Party Games | 5,829 → 11,681 | 16,296 → 5,851 | 3,871 → 3,934 | 0 → 0 | 64,540 → 36,668 | 0 → 0 | 0 → 0 | 0 → 0 |
| Photos Swipe demo | 778 → 778 | 106,011 → 90,916 | 199 → 199 | 4,282 → 4,297 | 0 → 0 | 0 → 0 | 0 → 0 | 227,343 → 0 |
| 404 | 3,218 → 5,610 | 3,205 → 2,548 | 2,141 → 2,141 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| Phone Racer redirect | 25,010 → 42,464 | 18,339 → 17,707 | 5,334 → 5,407 | 1,757,202 → 298,709 | 97,101 → 27,903 | 0 → 0 | 1,403,554 → 532,883 | 0 → 0 |

### During motion and input

| Page | JS heap MiB | Renderer MiB | GPU process MiB | CPU ms/s | Frame p50 ms | Frame p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Homepage | 4.31 → 3.59 | 70.77 → 57.85 | 155.22 → 135.3 | 54.45 → 40.35 | 16.7 → 16.7 | 16.8 → 16.7 |
| Roadster Racing | 4.74 → 4.61 | 154.18 → 153.41 | 193.09 → 189.3 | 47.69 → 55.1 | 16.7 → 16.7 | 16.8 → 16.8 |
| Photos Swipe | 3.89 → 3.73 | 89.94 → 78.9 | 147.9 → 147.1 | 68.46 → 70.1 | 16.7 → 16.7 | 16.7 → 16.7 |
| Fleety | 2.52 → 2.56 | 55.4 → 50.72 | 124.88 → 124.79 | 20.61 → 22.59 | 16.7 → 16.7 | 16.8 → 16.7 |
| Party Games | 2.29 → 2.22 | 38.08 → 37.73 | 123.25 → 122.84 | 11.92 → 12.19 | 16.7 → 16.7 | 16.7 → 16.8 |
| Photos Swipe demo | 3.39 → 3.38 | 65.63 → 67.02 | 135.4 → 133.54 | 28.67 → 31.83 | 16.7 → 16.7 | 16.8 → 16.7 |
| 404 | 3.14 → 2.95 | 45.37 → 44.97 | 127.7 → 127.73 | 10.67 → 11.43 | 16.7 → 16.7 | 16.7 → 16.8 |
| Phone Racer redirect | 5 → 4.63 | 186.35 → 154.2 | 238.37 → 186.62 | 44.56 → 51.19 | 16.7 → 16.7 | 16.8 → 16.8 |

## Tradeoffs

Mobile homepage LCP moved from 752 to 799 ms while blocking time fell from 62 to 10 ms. Mobile Photos Swipe, the demo, the 404 page and the legacy redirect reported higher blocking times. Desktop Roadster used more main-thread time during the reveal. Some CPU, memory and single-interaction readings also increased. The table preserves these results. Deferring media shifts decoding work into interactions where the images are needed. Image and video fallbacks, full character coverage for names, accessible HTML, and the original animation quality remain in place.

Astro already emitted static HTML, so the build retained it. Site-wide prefetching, a service worker and re-encoding the existing gameplay films would add unnecessary transfers, update complexity or visual loss. Pages controls transport compression and cache headers. The default browser cache is used.

## Scroll verification

The repository scroll check exercised two 600 px gestures per profile with system load below 3. Each cell gives main → branch. The touch target stayed on the page. Blocking counts non-passive touch or wheel listeners on the input path. posW/allW counts positioning writes and all style writes on the shelf and hint. posFrames counts frames flagged by the script's movement heuristic. All 16 rows passed.

| Config and run | Target | Blocking | posW/allW | posFrames | p50/p95 ms | Dropped/moving | Status |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| iphone13-webkit 1 | BODY.home → BODY.home | 0 → 0 | 0/34 → 0/32 | 0 → 2 | 16/20 → 16/18 | 2/51 → 0/51 | PASS → PASS |
| iphone13-webkit 2 | BODY.home → BODY.home | 0 → 0 | 0/32 → 0/32 | 2 → 1 | 16/19 → 16/18 | 0/51 → 0/51 | PASS → PASS |
| iphone13-chromium-cdp 1 | BODY.home → BODY.home | 0 → 0 | 0/33 → 0/33 | 3 → 3 | 16.7/16.7 → 16.7/16.7 | 0/68 → 0/68 | PASS → PASS |
| iphone13-chromium-cdp 2 | BODY.home → BODY.home | 0 → 0 | 0/33 → 0/33 | 4 → 3 | 16.7/16.7 → 16.7/16.8 | 0/68 → 0/68 | PASS → PASS |
| desktop-webkit 1 | BODY.home → BODY.home | 0 → 0 | 0/32 → 0/32 | 4 → 4 | 16/20 → 16/19 | 0/62 → 0/62 | PASS → PASS |
| desktop-webkit 2 | BODY.home → BODY.home | 0 → 0 | 0/32 → 0/32 | 4 → 4 | 16/20 → 16/19 | 0/62 → 0/62 | PASS → PASS |
| desktop-chromium 1 | BODY.home → BODY.home | 0 → 0 | 0/31 → 0/31 | 4 → 5 | 16.7/16.8 → 16.7/16.7 | 0/62 → 0/62 | PASS → PASS |
| desktop-chromium 2 | BODY.home → BODY.home | 0 → 0 | 0/33 → 0/31 | 5 → 4 | 16.7/16.8 → 16.7/16.8 | 0/62 → 0/62 | PASS → PASS |

WebKit and Chromium ran in emulation on Linux. No physical iPhone or Apple iOS Simulator was available. Both engines loaded the interactive page. All browser checks were headless or muted.

## Render comparisons

Each pair has the original on the left and optimized output on the right. Screenshots cover 1440 × 900, 390 × 844 and 820 × 1180 CSS pixels. The live GIFs sample real browser interactions. A separate clock-controlled capture advanced the orbit and car by the same 16 ms steps in each build. The demo deck used the same random selection for visual comparisons only. The original WebP and new AVIF textures differ slightly. In the six synchronized Roadster views no RGB channel differed by more than 6/255. Across the six homepage orbit views and both paused views, under 0.023% of pixels differed by more than 8/255 in any channel. The small differences are mostly at icon edges. The first three mobile gallery stops in reduced motion showed slightly different edge sampling on the same WebP files. I checked the paired views for alignment and content.

| Page | Desktop | Phone | Tablet | Motion |
| --- | ---: | ---: | ---: | ---: |
| Homepage | [desktop](home-desktop.png) | [mobile](home-mobile.png) | [tablet](home-tablet.png) | [desktop](home-desktop.gif) · [mobile](home-mobile.gif) |
| Roadster Racing | [desktop](roadster-desktop.png) | [mobile](roadster-mobile.png) | [tablet](roadster-tablet.png) | [desktop](roadster-desktop.gif) · [mobile](roadster-mobile.gif) |
| Photos Swipe | [desktop](photos-desktop.png) | [mobile](photos-mobile.png) | [tablet](photos-tablet.png) | [desktop](photos-desktop.gif) · [mobile](photos-mobile.gif) |
| Fleety | [desktop](fleety-desktop.png) | [mobile](fleety-mobile.png) | [tablet](fleety-tablet.png) | [desktop](fleety-desktop.gif) · [mobile](fleety-mobile.gif) |
| Party Games | [desktop](party-desktop.png) | [mobile](party-mobile.png) | [tablet](party-tablet.png) | [desktop](party-desktop.gif) · [mobile](party-mobile.gif) |
| Photos Swipe demo | [desktop](demo-desktop.png) | [mobile](demo-mobile.png) | [tablet](demo-tablet.png) | [desktop](demo-desktop.gif) · [mobile](demo-mobile.gif) |
| 404 | [desktop](missing-desktop.png) | [mobile](missing-mobile.png) | [tablet](missing-tablet.png) | [desktop](missing-desktop.gif) · [mobile](missing-mobile.gif) |
| Phone Racer redirect | [desktop](legacy-desktop.png) | [mobile](legacy-mobile.png) | [tablet](legacy-tablet.png) | See Roadster Racing |

### Homepage

- paused · [desktop](home-desktop-paused.png) · [mobile](home-mobile-paused.png)
- reduce-shelf · [desktop](home-desktop-reduce-shelf.png) · [mobile](home-mobile-reduce-shelf.png)
- shelf · [desktop](home-desktop-shelf.png) · [mobile](home-mobile-shelf.png)

### Roadster Racing

- dialog · [desktop](roadster-desktop-dialog.png) · [mobile](roadster-mobile-dialog.png)
- reduce-step4 · [desktop](roadster-desktop-reduce-step4.png) · [mobile](roadster-mobile-reduce-step4.png)
- reveal · [desktop](roadster-desktop-reveal.png) · [mobile](roadster-mobile-reveal.png)
- step1 · [desktop](roadster-desktop-step1.png) · [mobile](roadster-mobile-step1.png)
- step5 · [desktop](roadster-desktop-step5.png) · [mobile](roadster-mobile-step5.png)
- step7 · [desktop](roadster-desktop-step7.png) · [mobile](roadster-mobile-step7.png)

### Photos Swipe

- dialog · [desktop](photos-desktop-dialog.png) · [mobile](photos-mobile-dialog.png)
- how · [desktop](photos-desktop-how.png) · [mobile](photos-mobile-how.png)

### Fleety

- dialog · [desktop](fleety-desktop-dialog.png) · [mobile](fleety-mobile-dialog.png)
- screens · [desktop](fleety-desktop-screens.png) · [mobile](fleety-mobile-screens.png)
- week · [desktop](fleety-desktop-week.png) · [mobile](fleety-mobile-week.png)

### Party Games

- join · [desktop](party-desktop-join.png) · [mobile](party-mobile-join.png)
