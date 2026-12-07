# svg-fns

## 0.2.0

### Minor Changes

- [`38c566a`](https://github.com/svg-fns/svg-fns/commit/38c566af70acac7abaf39f8997e9f770ac9ed16d) Thanks [@mayank1513](https://github.com/mayank1513)! - - Add `@svg-fns/resvg-wasm` for universal Edge/Worker/browser WASM SVG-to-PNG rasterization (`initResvgWasm`, `svgToPngWasm`).
  - Add `ensureSvgPixelDimensions`, `measureSvgFontScale`, and `stripStyle` option on `tightlyCropSvg` in `@svg-fns/layout`.
  - Add `useWorker` inline `OffscreenCanvas` worker rasterization, `maxCanvasDim` clamping, and `workerTimeout` fallback in `@svg-fns/svg2img`, and configure `@svg-fns/convert` as an alias of `@svg-fns/svg2img`.
  - Refactor `@svg-fns/info` color extraction into a shared `collectSvgColors` helper.

### Patch Changes

- Updated dependencies [[`38c566a`](https://github.com/svg-fns/svg-fns/commit/38c566af70acac7abaf39f8997e9f770ac9ed16d)]:
  - @svg-fns/layout@0.2.0
  - @svg-fns/svg2img@0.3.0
  - @svg-fns/info@1.0.1

## 0.1.2

### Patch Changes

- Updated dependencies [e09c1ab]
- Updated dependencies [3855768]
- Updated dependencies [1bc979f]
  - @svg-fns/utils@2.0.0
  - @svg-fns/svg2img@0.2.0
  - @svg-fns/info@1.0.0
  - @svg-fns/layout@0.1.0
  - @svg-fns/math@0.0.0

## 0.1.1

### Patch Changes

- 55b691e: Added `getBBoxWithTransform` utility and replaced direct `getBBox` usage with it for accurate bounding box calculations (accounts for transforms).
- Updated dependencies [55b691e]
  - @svg-fns/layout@0.1.0

## 0.1.0

### Minor Changes

- 8e21180: Add two new packages to the svg-fns ecosystem:
  - **@svg-fns/layout** — helpers for positioning, bounding boxes, alignment, and padding.
  - **@svg-fns/types** — shared TypeScript types (Rect, Point, Matrix, Padding) for consistent geometry definitions.

- 80d313a: Added core math utilities for SVG:
  - 2D affine transform helpers (`composeMatrices`, `applyMatrixToPoint`, `decomposeMatrix`, etc.)
  - Geometry helpers (`distance`, `midpoint`, `slope`, `rotatePoint`, `almostEqual`)
  - Path helpers (`polarToCartesian`, `cartesianToPolar`, `arcPath`)

### Patch Changes

- Updated dependencies [1222bc6]
- Updated dependencies [516dd38]
  - @svg-fns/svg2img@0.1.0
  - @svg-fns/utils@1.1.0

## 0.0.2

### Patch Changes

- Updated dependencies [8ebb095]
- Updated dependencies [c806140]
  - @svg-fns/io@1.0.0
  - @svg-fns/info@1.0.0
  - @svg-fns/svg2img@0.0.0

## 0.0.1

### Patch Changes

- ccf682e: Update readme and clean up
