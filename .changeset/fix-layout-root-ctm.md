---
"@svg-fns/layout": patch
---

Fix `getBBoxWithTransform` applying viewport CTM scaling/offset to root `<svg>` elements and resolve descendant element CTMs relative to the root `<svg>` user coordinate space.
