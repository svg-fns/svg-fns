# @svg-fns/info

## 1.0.1

### Patch Changes

- [`38c566a`](https://github.com/svg-fns/svg-fns/commit/38c566af70acac7abaf39f8997e9f770ac9ed16d) Thanks [@mayank1513](https://github.com/mayank1513)! - - Add `@svg-fns/resvg-wasm` for universal Edge/Worker/browser WASM SVG-to-PNG rasterization (`initResvgWasm`, `svgToPngWasm`).
  - Add `ensureSvgPixelDimensions`, `measureSvgFontScale`, and `stripStyle` option on `tightlyCropSvg` in `@svg-fns/layout`.
  - Add `useWorker` inline `OffscreenCanvas` worker rasterization, `maxCanvasDim` clamping, and `workerTimeout` fallback in `@svg-fns/svg2img`, and configure `@svg-fns/convert` as an alias of `@svg-fns/svg2img`.
  - Refactor `@svg-fns/info` color extraction into a shared `collectSvgColors` helper.

## 1.0.0

### Major Changes

- 8ebb095: ### 🆕 What's changing
  - Export **server-only utilities** from `./server`.
  - Root index exports **client-safe APIs only**

  ### ⚠️ Breaking Changes
  - Consumers importing server-only utilities from the root (`@svg-fns/io` or `@svg-fns/info`) must now import from `./server`:
    - `@svg-fns/io/server`
    - `@svg-fns/info/server`
  - Root index now strictly exports **client-safe APIs**.
