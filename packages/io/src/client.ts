import type { IOConfig } from "./types";

/**
 * @svg-fns/io
 *
 * Feather-light I/O utilities for working with SVG.
 *
 * 📐 Principles
 *  - No dependencies (uses @xmldom/xmldom only if needed in server, lazy-loaded).
 *  - Works in both Client + server.
 *  - Client: sync API using `DOMParser` + `XMLSerializer` with built-in sanitization.
 *  - Node: async API; loads @xmldom/xmldom at runtime.
 *  - Dev-friendly errors on invalid input.
 */

let DOMParserImpl: typeof DOMParser | undefined;
let XMLSerializerImpl: typeof XMLSerializer | undefined;

const DANGEROUS_SVG_TAGS = new Set([
  "script",
  "iframe",
  "object",
  "embed",
  "applet",
  "base",
  "meta",
]);

const URI_ATTRS = new Set([
  "href",
  "xlink:href",
  "src",
  "action",
  "formaction",
  "data",
  "poster",
]);

const isDangerousUri = (value: string): boolean => {
  // Strip ASCII control characters and whitespace before checking scheme
  let normalized = "";
  for (let i = 0; i < value.length; i++) {
    if (value.charCodeAt(i) > 0x20) {
      normalized += value[i];
    }
  }
  const lower = normalized.toLowerCase();
  return (
    lower.startsWith("javascript:") ||
    lower.startsWith("vbscript:") ||
    lower.startsWith("data:text/html")
  );
};

const stripDangerousAttrs = (
  el: Element,
  removeScripts: boolean,
  removeEventHandlers: boolean,
) => {
  for (const attr of [...el.attributes]) {
    const name = attr.name.toLowerCase();
    if (removeEventHandlers && name.startsWith("on")) {
      el.removeAttribute(attr.name);
      continue;
    }
    if (
      removeScripts &&
      (URI_ATTRS.has(name) || attr.localName?.toLowerCase() === "href") &&
      isDangerousUri(attr.value)
    ) {
      el.removeAttribute(attr.name);
    }
  }
};

/**
 * Sanitizes an `SVGSVGElement` in place by removing scripts, event handlers,
 * dangerous URI schemes, and optionally `foreignObject` elements.
 */
export const sanitizeSvgElement = (
  svg: Element,
  config: Pick<
    IOConfig,
    "removeScripts" | "removeEventHandlers" | "removeForeignObject"
  > = {},
) => {
  const {
    removeScripts = true,
    removeEventHandlers = true,
    removeForeignObject = false,
  } = config;

  stripDangerousAttrs(svg, removeScripts, removeEventHandlers);

  for (const el of [...svg.querySelectorAll("*")]) {
    const tag = el.localName.toLowerCase();
    if (removeScripts && DANGEROUS_SVG_TAGS.has(tag)) {
      el.remove();
      continue;
    }
    if (removeForeignObject && tag === "foreignobject") {
      el.remove();
      continue;
    }
    if (removeScripts && (tag === "set" || tag.startsWith("animate"))) {
      const targetAttr = el.getAttribute("attributeName")?.trim().toLowerCase();
      if (
        targetAttr === "href" ||
        targetAttr === "xlink:href" ||
        targetAttr?.startsWith("on")
      ) {
        el.remove();
        continue;
      }
    }
    stripDangerousAttrs(el, removeScripts, removeEventHandlers);
  }
};

/**
 * Parses an SVG string into an `SVGSVGElement` using `DOMParser` with permissive
 * `<svg>` lookup and sanitization.
 */
export const unsafeParseSvg = (
  svgString: string,
  config: Pick<
    IOConfig,
    | "domParser"
    | "removeScripts"
    | "removeEventHandlers"
    | "removeForeignObject"
  >,
) => {
  const Parser = config.domParser ?? DOMParserImpl ?? window.DOMParser;
  const parser = new Parser();
  const doc = parser.parseFromString(svgString.trim(), "image/svg+xml");
  const svg =
    doc.documentElement?.nodeName.toUpperCase() === "SVG"
      ? doc.documentElement
      : doc.getElementsByTagName("svg")[0];
  if (!svg) {
    throw new Error("Invalid SVG: root element is not <svg>");
  }

  sanitizeSvgElement(svg, config);
  return svg as unknown as SVGSVGElement;
};

/**
 * Parse an SVG string into an SVGSVGElement (client side).
 *
 * @remarks
 * Uses `DOMParser` with `"image/svg+xml"` and sanitizes scripts and event handlers
 * by default.
 *
 * @throws Error if the root element is not <svg> (for `strict` mode).
 */
export const parseSvg = (
  svgString: string,
  config: IOConfig = {},
): SVGSVGElement => {
  const { domParser, unsafe = false, strict = true } = config;

  if (unsafe) {
    return unsafeParseSvg(svgString, config);
  }

  const Parser = domParser ?? DOMParserImpl ?? window.DOMParser;
  const parser = new Parser();
  const doc = parser.parseFromString(svgString, "image/svg+xml");
  const svg = doc.documentElement;
  if (strict && svg?.nodeName.toUpperCase() !== "SVG") {
    throw new Error("Invalid SVG: root element is not <svg>");
  }
  if (svg) {
    sanitizeSvgElement(svg, config);
  }
  return svg as unknown as SVGSVGElement;
};

/**
 * Serialize an SVGSVGElement back to string (browser, sync).
 *
 * @remarks
 * Uses XMLSerializer instead of element.outerHTML to ensure
 * consistent, standards-compliant output across browsers and Server.
 * outerHTML is simpler but may drop namespaces or produce inconsistent markup.
 */
export const serializeSvg = (
  element: SVGSVGElement,
  config: IOConfig = {},
): string => {
  const Serializer =
    config.xmlSerializer ?? XMLSerializerImpl ?? window.XMLSerializer;
  const serializer = new Serializer();
  return serializer.serializeToString(element as unknown as Node);
};
