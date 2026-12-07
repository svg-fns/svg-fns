# @svg-fns/layout

## 0.2.0

### Minor Changes

- [`38c566a`](https://github.com/svg-fns/svg-fns/commit/38c566af70acac7abaf39f8997e9f770ac9ed16d) Thanks [@mayank1513](https://github.com/mayank1513)! - - Add `@svg-fns/resvg-wasm` for universal Edge/Worker/browser WASM SVG-to-PNG rasterization (`initResvgWasm`, `svgToPngWasm`).
  - Add `ensureSvgPixelDimensions`, `measureSvgFontScale`, and `stripStyle` option on `tightlyCropSvg` in `@svg-fns/layout`.
  - Add `useWorker` inline `OffscreenCanvas` worker rasterization, `maxCanvasDim` clamping, and `workerTimeout` fallback in `@svg-fns/svg2img`, and configure `@svg-fns/convert` as an alias of `@svg-fns/svg2img`.
  - Refactor `@svg-fns/info` color extraction into a shared `collectSvgColors` helper.

## 0.1.0

### Minor Changes

- 55b691e: Added `getBBoxWithTransform` utility and replaced direct `getBBox` usage with it for accurate bounding box calculations (accounts for transforms).
