---
"@svg-fns/io": patch
---

Replace `innerHTML` parsing in `unsafeParseSvg` with `DOMParser` and sanitize parsed SVGs by default in `parseSvg` and `unsafeParseSvg` via `sanitizeSvgElement` (stripping scripts, dangerous embedded elements, `on*` event handlers, dangerous URI schemes, and SMIL `href`/`on*` animations).
