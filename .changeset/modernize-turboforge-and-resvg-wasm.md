---

"@svg-fns/resvg-wasm": minor
"@svg-fns/layout": minor
"@svg-fns/svg2img": minor
"@svg-fns/info": patch
"svg-fns": minor
---

- Add `@svg-fns/resvg-wasm` for universal Edge/Worker/browser WASM SVG-to-PNG rasterization (`initResvgWasm`, `svgToPngWasm`).
- Add `ensureSvgPixelDimensions`, `measureSvgFontScale`, and `stripStyle` option on `tightlyCropSvg` in `@svg-fns/layout`.
- Add `useWorker` inline `OffscreenCanvas` worker rasterization, `maxCanvasDim` clamping, and `workerTimeout` fallback in `@svg-fns/svg2img`, and configure `@svg-fns/convert` as an alias of `@svg-fns/svg2img`.
- Refactor `@svg-fns/info` color extraction into a shared `collectSvgColors` helper.
