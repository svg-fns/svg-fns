# @svg-fns/io

## 1.0.2

### Patch Changes

- [`45a9bdb`](https://github.com/svg-fns/svg-fns/commit/45a9bdb186dac6642550cea79f827c7b7991a48b) Thanks [@mayank1513](https://github.com/mayank1513)! - Replace `innerHTML` parsing in `unsafeParseSvg` with `DOMParser` and sanitize parsed SVGs by default in `parseSvg` and `unsafeParseSvg` via `sanitizeSvgElement` (stripping scripts, dangerous embedded elements, `on*` event handlers, dangerous URI schemes, and SMIL `href`/`on*` animations).

## 1.0.1

### Patch Changes

- 505c01f: Fixed type exports — now exporting `SVGSVGElement` instead of the generic `SVGElement` for better correctness in DOM typings.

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
