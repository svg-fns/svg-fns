---
"@svg-fns/svg2img": patch
---

- `@svg-fns/svg2img`: Retry `blob:` SVG `SecurityError`s with a `data:image/svg+xml` URL in `svgToBlob`, rethrow `SecurityError` immediately in `encodeCanvasWithFallback` without misleading format-fallback warnings, and document tainted-canvas caveats in README.
