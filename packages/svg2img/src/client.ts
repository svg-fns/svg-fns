import { blobToDataURL, canvasToBlob, resolveDimensions } from "@svg-fns/utils";
import type { Options, SvgConversionResult } from "./types";
import { parseOptions } from "./utils";

/**
 * Draws an image or bitmap onto a 2D canvas context respecting the requested fit mode.
 */
const drawFittedImage = (
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  image: HTMLImageElement | ImageBitmap,
  w: number,
  h: number,
  fit: string | undefined,
  hasExplicitSize: boolean,
) => {
  if (fit === "fill" || !hasExplicitSize) {
    ctx.drawImage(image, 0, 0, w, h);
    return;
  }

  const scaleX = w / image.width;
  const scaleY = h / image.height;
  let scaleFactor: number;

  switch (fit) {
    case "cover":
      scaleFactor = Math.max(scaleX, scaleY);
      break;
    case "inside":
      scaleFactor = Math.min(1, Math.min(scaleX, scaleY));
      break;
    case "outside":
      scaleFactor = Math.max(1, Math.max(scaleX, scaleY));
      break;
    default:
      scaleFactor = Math.min(scaleX, scaleY);
      break;
  }

  const dx = (w - image.width * scaleFactor) / 2;
  const dy = (h - image.height * scaleFactor) / 2;
  ctx.drawImage(
    image,
    dx,
    dy,
    image.width * scaleFactor,
    image.height * scaleFactor,
  );
};

/**
 * Convert SVG → Blob in the browser.
 *
 * @param svg - The SVG markup string.
 * @param opts - Conversion options {@link Options}.
 * @returns A promise resolving to {@link SvgConversionResult}. If format is `"svg"`, use `@svg-fns/info`, or `@svg-fns/geometry` to get SVG dimensions or to transform
 *
 * Notes:
 * - Prefers `OffscreenCanvas` for better performance; falls back to `<canvas>` if unavailable.
 * - If `format === "svg"` → returns the raw Blob; **width, height, scale are undefined**
 *   (no rasterization performed). Options like `fit` and `scale` are ignored.
 * - Ideal for client-side exports, downloads, and previews.
 */
export const svgToBlob = async (
  svg: string,
  opts?: Options,
): Promise<SvgConversionResult> => {
  const { format, quality, scale, background, fit, ...rest } =
    parseOptions(opts);

  const svgBlob = new Blob([svg], { type: "image/svg+xml" });
  if (format === "svg") {
    return { blob: svgBlob, format };
  }

  const img = new Image();
  img.src = URL.createObjectURL(svgBlob);
  await new Promise<void>((res, rej) => {
    img.onload = () => res();
    img.onerror = rej;
  });
  URL.revokeObjectURL(img.src);

  const { width, height } = resolveDimensions(rest, img);

  const w = Math.round(width * scale);
  const h = Math.round(height * scale);

  const canvas = Object.assign(document.createElement("canvas"), {
    width: w,
    height: h,
  });

  const ctx = canvas.getContext("2d");

  if (!ctx) throw new Error("[svgToBlob] Canvas context not available");

  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);
  }

  drawFittedImage(ctx, img, w, h, fit, Boolean(rest.width && rest.height));

  const mimeType = `image/${format === "jpg" ? "jpeg" : format}`;
  try {
    const blob = await canvasToBlob(canvas, mimeType, quality);
    return { blob, width: w, height: h, format, scale };
  } catch {
    console.warn(
      `[svgToBlob] Format "${format}" unsupported. Falling back to PNG.`,
    );
    const blob = await canvasToBlob(canvas, "image/png", quality);
    return { blob, width: w, height: h, format: "png", scale };
  }
};

/**
 * Interface for the data expected by the Web Worker logic.
 * This structure allows a single object to be passed via postMessage.
 */
interface WorkerInput {
  svg: string;
  opts?: Options;
}

/**
 * Core function to convert SVG to a rasterized Blob, intended EXCLUSIVELY for use
 * inside a Web Worker thread.
 * * It bypasses main-thread APIs (Image, document.createElement, URL.createObjectURL)
 * in favor of high-performance worker APIs (OffscreenCanvas, createImageBitmap).
 * * @param data - An object containing the SVG markup and conversion options.
 * @returns A promise resolving to the SvgConversionResult containing the rasterized Blob.
 */
export const svgToBlobWorkerLogic = async (
  data: WorkerInput,
): Promise<SvgConversionResult> => {
  const { svg, opts } = data;

  const { format, quality, scale, background, fit, ...rest } =
    parseOptions(opts);

  const svgBlob = new Blob([svg], { type: "image/svg+xml" });
  if (format === "svg") {
    // Return raw Blob if SVG format is requested (no rasterization needed).
    // Note: Dimensions are undefined as per documentation for this format.
    return { blob: svgBlob, format };
  }

  // Load SVG using createImageBitmap (Optimal Worker API)
  // This is asynchronous and non-blocking, directly decoding the SVG into a bitmap.
  const imgBitmap = await createImageBitmap(svgBlob);

  // Resolve Final Dimensions
  // Dimensions must be resolved using the bitmap's intrinsic size
  const { width, height } = resolveDimensions(rest, imgBitmap);

  const w = Math.round(width * scale);
  const h = Math.round(height * scale);

  const canvas = new OffscreenCanvas(w, h);

  const ctx = canvas.getContext("2d") as OffscreenCanvasRenderingContext2D;

  if (!ctx)
    throw new Error("[svgToBlobWorkerLogic] Canvas context not available");

  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);
  }

  drawFittedImage(
    ctx,
    imgBitmap,
    w,
    h,
    fit,
    Boolean(rest.width && rest.height),
  );

  const mimeType = `image/${format === "jpg" ? "jpeg" : format}`;
  try {
    const blob = await canvas.convertToBlob({ type: mimeType, quality });
    return { blob, width: w, height: h, format, scale };
  } catch {
    // Fallback to PNG if the requested format (e.g., WebP) is unsupported by the browser's worker context.
    console.warn(
      `[svgToBlobWorkerLogic] Format "${format}" unsupported. Falling back to PNG.`,
    );
    const blob = await canvas.convertToBlob({ type: "image/png", quality });
    return { blob, width: w, height: h, format: "png", scale };
  }
};

/**
 * Convert SVG → Data URL (Browser).
 *
 * @param svg - The SVG markup string.
 * @param opts - Conversion options {@link Options}.
 * @returns A promise resolving to {@link SvgConversionResult}. If format is `"svg"`, use `@svg-fns/info`, or `@svg-fns/geometry` to get SVG dimensions or to transform
 *
 * Encodes output as `data:image/...;base64,...` for direct embedding in:
 * - `<img>` tags
 * - CSS backgrounds
 * - DOCX documents (via {@link https://github.com/md2docx/mdast2docx mdast2docx})
 */
export const svgToDataUrl = async (
  svg: string,
  opts?: Options,
): Promise<SvgConversionResult> => {
  const res = await svgToBlob(svg, opts);
  if (res.blob) res.dataUrl = await blobToDataURL(res.blob);
  return res;
};

/**
 * Convert SVG → File Download (Browser).
 *
 *
 * @param svg - The SVG markup string.
 * @param filename - The output filename. Defaults to `"image"`.
 * @param opts - Conversion options {@link Options}.
 * @returns A promise resolving to {@link SvgConversionResult}. If format is `"svg"`, use `@svg-fns/info`, or `@svg-fns/geometry` to get SVG dimensions or to transform
 *
 * Downloads the SVG or rasterized image to the user's device.
 */
export const downloadSvg = async (
  svg: string | SVGSVGElement,
  filename?: string,
  opts?: Options,
): Promise<SvgConversionResult> => {
  const svgStr = typeof svg === "string" ? svg : svg.outerHTML;
  const res = await svgToBlob(svgStr, opts);

  if (!res.blob) {
    throw new Error("Failed to convert SVG to Blob");
  }

  const a = document.createElement("a");
  a.href = URL.createObjectURL(res.blob);
  a.download = filename?.includes(".")
    ? filename
    : `${filename ?? "image"}.${res.format}`;

  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  // Delay revoke to ensure browser processes click
  setTimeout(() => URL.revokeObjectURL(a.href), 0);

  return res;
};
