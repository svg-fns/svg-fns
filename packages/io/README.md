# @svg-fns/io <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 40px"/>

<p className="flex gap-2">
  <a href="https://github.com/svg-fns/svg-fns/actions/workflows/ci.yml" rel="noopener noreferrer">
    <img alt="CI" src="https://github.com/svg-fns/svg-fns/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://codecov.io/gh/svg-fns/svg-fns/tree/main/packages/io" rel="noopener noreferrer">
    <img alt="codecov" src="https://codecov.io/gh/svg-fns/svg-fns/graph/badge.svg?flag=@svg-fns/io" />
  </a>
  <a href="https://npmjs.com/package/@svg-fns/io" rel="noopener noreferrer">
    <img alt="npm version" src="https://img.shields.io/npm/v/@svg-fns/io" />
  </a>
  <a href="https://npmjs.com/package/@svg-fns/io" rel="noopener noreferrer">
    <img alt="npm downloads" src="https://img.shields.io/npm/d18m/@svg-fns/io" />
  </a>
  <a href="https://npmjs.com/package/@svg-fns/io" rel="noopener noreferrer">
    <img alt="npm bundle size" src="https://img.shields.io/bundlephobia/minzip/@svg-fns/io" />
  </a>
  <img alt="license" src="https://img.shields.io/npm/l/@svg-fns/io" />
</p>

Feather-light **I/O utilities for working with SVGs** in **browser** and **Node.js**. Minimal, dev-friendly, and universal.

---

## TL;DR 🚀

| Feature                           | Browser | Node.js                     | Notes                                      |
| --------------------------------- | ------- | --------------------------- | ------------------------------------------ |
| Parse SVG string → `SVGElement`   | ✅ sync | ✅ async (`@xmldom/xmldom`) | `DOMParser` + built-in sanitization        |
| Serialize `SVGElement` → string   | ✅ sync | ✅ async                    | Standards-compliant (`XMLSerializer`)      |
| Load from string, URL, File, Blob | ✅      | ✅ string + URL             | Unified API across envs                    |
| Permissive `<svg>` lookup         | ✅      | ❌                          | `unsafe: true` searches for nested `<svg>` |

---

## Why @svg-fns/io?

- **Feather-light:** No dependencies unless in Node.js.
- **Universal:** Works in browser + Node.
- **Dev-friendly:** Throws meaningful errors, ideal for library authors and apps.
- **Secure:** Unsafe mode is optional and clearly documented.
- **Composable:** Integrates with other `svg-fns` groups (convert, geometry, style, etc.).
- **OSS-advantage:** Designed for corporate, personal, and open-source projects.

---

## Features

<details>
<summary>Parsing</summary>

- `parseSvg(svgString, config?)` – sync in browser (`DOMParser` + sanitization), async in Node.js.
- `unsafeParseSvg(svgString, config)` – permissive `<svg>` lookup via `DOMParser` with sanitization.
- `sanitizeSvgElement(svg, config?)` – strips scripts, event handlers, dangerous URIs, and optional `<foreignObject>`.
- `parseSvgServer(svgString, config?)` – async Node.js parser.

</details>

<details>
<summary>Serialization</summary>

- `serializeSvgBrowser(svgElement, config?)` – sync, standards-compliant.
- `serializeSvgNode(svgElement, config?)` – async Node.js serializer.
- `serializeSvg(svgElement, config?)` – universal wrapper.

</details>

<details>
<summary>Loading SVGs</summary>

- `loadSvg(input: string | File | Blob | URL, config?)` – unified loader.
  - Browser: string, File, Blob, URL
  - Node.js: string, URL (via fetch)

</details>

---

## Usage Examples

```ts
import { parseSvg, serializeSvg, loadSvg } from "@svg-fns/io";

// parse SVG safely
const svgEl = parseSvg(`<svg><circle cx="5" cy="5" r="5"/></svg>`);

// serialize back to string
const svgString = serializeSvg(svgEl);

// load from URL
const svgFromUrl = await loadSvg("https://example.com/icon.svg");
```

---

## Browser & Node Compatibility

| Feature                   | Browser | Node.js                                |
| ------------------------- | ------- | -------------------------------------- |
| DOMParser / XMLSerializer | ✅      | ❌ (needs @xmldom/xmldom, lazy-loaded) |
| Built-in sanitization     | ✅      | ❌ (raw XML DOM)                       |
| File / Blob               | ✅      | ❌ natively                            |
| URL fetch                 | ✅      | ✅ (node-fetch / global fetch)         |

---

## Security Notes

- Client-side `parseSvg` and `unsafeParseSvg` use `DOMParser` with `"image/svg+xml"` (never `innerHTML`) and sanitize parsed SVGs by default via `sanitizeSvgElement`.
- Default sanitization removes `<script>`, `<iframe>`, `<object>`, `<embed>`, `<applet>`, `<base>`, `<meta>`, `on*` event handler attributes, `javascript:` / `vbscript:` / `data:text/html` URIs, and SMIL `<set>` / `<animate*>` elements targeting `href`, `xlink:href`, or `on*`.
- Pass `removeForeignObject: true` when mounting untrusted SVGs into the live DOM to also strip `<foreignObject>` elements.

---

## Installation

```bash
pnpm add @svg-fns/io
```

**_or_**

```
npm install @svg-fns/io
```

---

## Configuration (`IOConfig`)

| Option                | Type                 | Default | Description                                                          |
| --------------------- | -------------------- | ------- | -------------------------------------------------------------------- |
| `unsafe`              | boolean              | false   | Browser only: use permissive `<svg>` lookup                          |
| `removeScripts`       | boolean              | true    | Strip `<script>`, dangerous tags, and `javascript:`/`vbscript:` URIs |
| `removeEventHandlers` | boolean              | true    | Strip `on*` event handler attributes                                 |
| `removeForeignObject` | boolean              | false   | Remove `<foreignObject>` elements                                    |
| `strict`              | boolean              | true    | Validate root element is `<svg>`                                     |
| `domParser`           | typeof DOMParser     | auto    | Custom parser                                                        |
| `xmlSerializer`       | typeof XMLSerializer | auto    | Custom serializer                                                    |

---

## Contribution & Sponsorship

`@svg-fns/io` thrives with your feedback, PRs, and sponsorship:

- ⭐ Star to show support
- 📝 Submit issues / PRs for bug fixes, new features
- 💖 Sponsor via GitHub Sponsors or Patreon

We welcome **OSS, corporate, and personal project use** — MPL 2.0 ensures safe adoption in commercial products.

---

## SEO & AI-Friendly Tips

- Keywords: `SVG utilities`, `SVG parser`, `SVG serializer`, `SVG Node.js`, `feather-light SVG library`, `universal SVG library`.
- AI usage: The functions are deterministic and type-safe; perfect for AI-assisted SVG generation pipelines.

---

## Roadmap / Future Enhancements

- `convert` utilities: Base64, raster, download
- `geometry` utilities: crop, resize, merge
- `style` utilities: inline, optimize, strip scripts/styles
- Framework JSX/TSX output (`react`, `vue`, `solid`)

## License

This library is licensed under the MPL-2.0 open-source license.

> <img src="https://raw.githubusercontent.com/mayank1513/mayank1513/main/popper.png" style="height: 20px"/> Please enroll in [our courses](https://mayank-chaudhari.vercel.app/courses) or [sponsor](https://github.com/sponsors/mayank1513) our work.

<hr />

<p align="center" style="text-align:center">with 💖 by <a href="https://mayank-chaudhari.vercel.app" target="_blank">Mayank Kumar Chaudhari</a></p>
