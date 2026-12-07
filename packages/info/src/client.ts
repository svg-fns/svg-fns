import { collectSvgColors } from "./colors";

/**
 * @module @svg-fns/info/client
 *
 * High-performance, tree-shakeable utilities to extract structured **information** from SVG elements.
 * Works in both **browser** and **Node.js** (with a DOM shim like JSDOM).
 *
 * 👉 If you have an SVG string, first parse it with `{ parseSvg }` from `@svg-fns/io`.
 *
 * ## Features
 * - Get SVG dimensions and aspect ratio
 * - Compute bounding boxes (browser-native or Resvg fallback)
 * - Extract unique fill & stroke colors
 *
 * Designed for:
 * - **Web apps** (chart exports, previews)
 * - **Build pipelines** (image processing, asset analysis)
 * - **AI/automation workflows** (structured SVG metadata extraction)
 */

/**
 * Get the width and height of an SVG element.
 *
 * - Prefers explicit `width` / `height` attributes.
 * - Falls back to `viewBox` if dimensions are missing.
 *
 * @example
 * ```ts
 * const { width, height } = getSvgDimensions(svgElement);
 * ```
 */
export const getSvgDimensions = (svg: SVGSVGElement) => {
  const width = parseFloat(svg.getAttribute("width") || "0");
  const height = parseFloat(svg.getAttribute("height") || "0");

  if (width && height) return { width, height };

  const viewBox = svg.getAttribute("viewBox");
  if (viewBox) {
    const [, , w, h] = viewBox.split(/[\s,]+/).map(parseFloat);
    return { width: w, height: h };
  }

  return { width: 0, height: 0 };
};

/**
 * Get the aspect ratio (`width ÷ height`) of an SVG element.
 *
 * - Uses `getSvgDimensions` internally.
 * - Returns `Infinity` if height is `0`.
 *
 * @example
 * ```ts
 * const ratio = getSvgAspectRatio(svgElement); // e.g. 1.777...
 * ```
 */
export const getSvgAspectRatio = (svg: SVGSVGElement) => {
  const { width, height } = getSvgDimensions(svg);
  return height ? width / height : Infinity;
};

/**
 * Extract fill & stroke colors using computed styles (browser only) - high fidelity.
 */
export const getSvgColors = (svg: SVGSVGElement) =>
  collectSvgColors(svg, (el) => {
    const style = window.getComputedStyle(el);
    return {
      fill: style.getPropertyValue("fill"),
      stroke: style.getPropertyValue("stroke"),
    };
  });
