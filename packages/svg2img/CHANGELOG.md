# @svg-fns/svg2img

## 0.3.1

### Patch Changes

- [`d4ea2b4`](https://github.com/svg-fns/svg-fns/commit/d4ea2b4b540fe2ea6392fc331f8ec7c40d670858) Thanks [@mayank1513](https://github.com/mayank1513)! - - `@svg-fns/svg2img`: Retry `blob:` SVG `SecurityError`s with a `data:image/svg+xml` URL in `svgToBlob`, rethrow `SecurityError` immediately in `encodeCanvasWithFallback` without misleading format-fallback warnings, and document tainted-canvas caveats in README.

## 0.3.0

### Minor Changes

- [`38c566a`](https://github.com/svg-fns/svg-fns/commit/38c566af70acac7abaf39f8997e9f770ac9ed16d) Thanks [@mayank1513](https://github.com/mayank1513)! - - Add `@svg-fns/resvg-wasm` for universal Edge/Worker/browser WASM SVG-to-PNG rasterization (`initResvgWasm`, `svgToPngWasm`).
  - Add `ensureSvgPixelDimensions`, `measureSvgFontScale`, and `stripStyle` option on `tightlyCropSvg` in `@svg-fns/layout`.
  - Add `useWorker` inline `OffscreenCanvas` worker rasterization, `maxCanvasDim` clamping, and `workerTimeout` fallback in `@svg-fns/svg2img`, and configure `@svg-fns/convert` as an alias of `@svg-fns/svg2img`.
  - Refactor `@svg-fns/info` color extraction into a shared `collectSvgColors` helper.

## 0.2.0

### Minor Changes

- 1bc979f: Add worker support

### Patch Changes

- e09c1ab: Rename `blobToDataURLBrowser` to `blobToDataURL`.
- 3855768: Simplify canvasToBlob function. Use `canvas instanceof OffscreenCanvas` rather than requiring `isOffscreenCanvas` as first argument.

## 0.1.0

### Minor Changes

- 1222bc6: Add `downloadSvg` utility:
  - Converts SVG (string or element) into a blob and triggers file download in the browser.
  - Supports custom filename with automatic extension handling.
  - Returns `SvgConversionResult` for further inspection.
