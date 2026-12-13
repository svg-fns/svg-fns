import { blobToDataURL, canvasToBlob, resolveDimensions } from "@svg-fns/utils";
import type { Fit, Format, Options, SvgConversionResult } from "./types";
import { parseOptions } from "./utils";

const DEFAULT_MAX_CANVAS_DIM = 4096;
const DEFAULT_WORKER_TIMEOUT_MS = 15_000;

interface WorkerRequestMessage {
  id: number;
  svg: string;
  format: Format;
  scale: number;
  quality: number;
  background?: string;
  fit?: Fit;
  width?: number;
  height?: number;
  maxCanvasDim?: number;
}

interface WorkerResponseMessage {
  id: number;
  blob?: Blob;
  width?: number;
  height?: number;
  format?: Format;
  error?: string;
}

/**
 * Clamp target pixel dimensions to `maxDim` while preserving aspect ratio.
 */
const clampCanvasDimensions = (
  w: number,
  h: number,
  maxDim = DEFAULT_MAX_CANVAS_DIM,
): { w: number; h: number } => {
  if (maxDim <= 0 || (w <= maxDim && h <= maxDim)) {
    return { w: Math.max(1, Math.round(w)), h: Math.max(1, Math.round(h)) };
  }
  const ratio = Math.min(maxDim / w, maxDim / h);
  return {
    w: Math.max(1, Math.round(w * ratio)),
    h: Math.max(1, Math.round(h * ratio)),
  };
};

/**
 * Draws an image or bitmap onto a 2D canvas context respecting the requested fit mode.
 */
const drawFittedImage = (
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  image: HTMLImageElement | ImageBitmap,
  w: number,
  h: number,
  fit: Fit | undefined,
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
 * Returns true if an error is a canvas-tainting `SecurityError`.
 */
const isSecurityError = (err: unknown): boolean =>
  err instanceof Error &&
  (err.name === "SecurityError" ||
    /tainted canvas|security\s*error/i.test(err.message));

/**
 * Wraps a canvas-tainting error with actionable guidance for SVG rasterization.
 */
const createTaintedSvgError = (cause: unknown): Error => {
  const err = new Error(
    "Canvas tainted while rasterizing SVG (likely due to <foreignObject> or external <image>/url() references). Use @svg-fns/resvg-wasm or inline/remove external and <foreignObject> content.",
    { cause },
  );
  err.name = "SecurityError";
  return err;
};

/**
 * Encodes a canvas to the requested image format, falling back to PNG when the format is unsupported.
 * Security errors and PNG failures are rethrown immediately.
 */
const encodeCanvasWithFallback = async (
  toBlob: (mimeType: string) => Promise<Blob>,
  format: Format,
  w: number,
  h: number,
  scale: number,
  logPrefix: string,
): Promise<SvgConversionResult> => {
  const mimeType = `image/${format === "jpg" ? "jpeg" : format}`;
  try {
    const blob = await toBlob(mimeType);
    const actualFormat =
      blob.type && blob.type !== mimeType && blob.type === "image/png"
        ? "png"
        : format;
    return { blob, width: w, height: h, format: actualFormat, scale };
  } catch (err) {
    if (isSecurityError(err) || format === "png") {
      throw err;
    }
    console.warn(
      `[${logPrefix}] Format "${format}" unsupported. Falling back to PNG.`,
    );
    const blob = await toBlob("image/png");
    return { blob, width: w, height: h, format: "png", scale };
  }
};

const INLINE_WORKER_SCRIPT = `
self.onmessage = async (e) => {
  const { id, svg, format, scale, quality, background, fit, width, height, maxCanvasDim } = e.data;
  let bitmap;
  try {
    const svgBlob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    bitmap = await createImageBitmap(svgBlob);
    const origW = bitmap.width;
    const origH = bitmap.height;
    if (!origW || !origH || !Number.isFinite(origW) || !Number.isFinite(origH)) {
      throw new Error("Invalid SVG dimensions");
    }
    const aspect = origW / origH;
    let targetW = width ?? (height ? height * aspect : origW);
    let targetH = height ?? (width ? width / aspect : origH);
    const limit = maxCanvasDim > 0 ? maxCanvasDim : ${DEFAULT_MAX_CANVAS_DIM};
    let w = targetW * scale;
    let h = targetH * scale;
    if (w > limit || h > limit) {
      const ratio = Math.min(limit / w, limit / h);
      w *= ratio;
      h *= ratio;
    }
    w = Math.max(1, Math.round(w));
    h = Math.max(1, Math.round(h));
    const canvas = new OffscreenCanvas(w, h);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("OffscreenCanvas 2d context unavailable");
    if (background) {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, w, h);
    }
    if (fit === "fill" || !width || !height) {
      ctx.drawImage(bitmap, 0, 0, w, h);
    } else {
      const sx = w / origW;
      const sy = h / origH;
      let sf = Math.min(sx, sy);
      if (fit === "cover") sf = Math.max(sx, sy);
      else if (fit === "inside") sf = Math.min(1, Math.min(sx, sy));
      else if (fit === "outside") sf = Math.max(1, Math.max(sx, sy));
      ctx.drawImage(bitmap, (w - origW * sf) / 2, (h - origH * sf) / 2, origW * sf, origH * sf);
    }
    const mime = "image/" + (format === "jpg" ? "jpeg" : format);
    let outBlob = await canvas.convertToBlob({ type: mime, quality });
    let actualFormat = format;
    if (!outBlob || outBlob.size === 0) {
      throw new Error("OffscreenCanvas produced empty blob");
    }
    if (outBlob.type && outBlob.type !== mime) {
      actualFormat = outBlob.type === "image/png" ? "png" : format;
    }
    self.postMessage({ id, blob: outBlob, width: w, height: h, format: actualFormat });
  } catch (err) {
    self.postMessage({ id, error: err instanceof Error ? err.message : String(err) });
  } finally {
    bitmap?.close?.();
  }
};
`;

let workerInstance: Worker | null = null;
let workerBlobUrl: string | null = null;
let workerUnavailable = false;
let nextWorkerReqId = 1;
const pendingWorkerReqs = new Map<
  number,
  {
    resolve: (res: SvgConversionResult) => void;
    reject: (err: Error) => void;
    timer: ReturnType<typeof setTimeout>;
  }
>();

/**
 * Revokes the cached inline Worker Blob URL if one is still active.
 */
const revokeWorkerBlobUrl = () => {
  if (workerBlobUrl) {
    URL.revokeObjectURL(workerBlobUrl);
    workerBlobUrl = null;
  }
};

/**
 * Terminates the inline SVG Worker and rejects all in-flight requests with `reason`.
 */
const resetWorker = (reason: string) => {
  revokeWorkerBlobUrl();
  for (const [, entry] of pendingWorkerReqs) {
    clearTimeout(entry.timer);
    entry.reject(new Error(reason));
  }
  pendingWorkerReqs.clear();
  workerInstance?.terminate();
  workerInstance = null;
};

/**
 * Lazily creates and returns a reusable inline Web Worker for `OffscreenCanvas` SVG rasterization.
 */
const getSvgWorker = (): Worker | null => {
  if (workerUnavailable) return null;
  if (workerInstance) return workerInstance;
  if (
    typeof Worker === "undefined" ||
    typeof OffscreenCanvas === "undefined" ||
    typeof createImageBitmap === "undefined" ||
    typeof URL.createObjectURL !== "function"
  ) {
    return null;
  }
  try {
    const blob = new Blob([INLINE_WORKER_SCRIPT], {
      type: "application/javascript",
    });
    workerBlobUrl = URL.createObjectURL(blob);
    workerInstance = new Worker(workerBlobUrl);
    workerInstance.onmessage = (e: MessageEvent<WorkerResponseMessage>) => {
      // Safe to revoke Blob URL once worker has initialized and responded
      revokeWorkerBlobUrl();
      const { id, blob: outBlob, width, height, format, error } = e.data ?? {};
      const entry = pendingWorkerReqs.get(id);
      if (!entry) return;
      clearTimeout(entry.timer);
      pendingWorkerReqs.delete(id);
      if (error || !outBlob) {
        entry.reject(new Error(error ?? "Worker rasterization failed"));
      } else {
        entry.resolve({
          blob: outBlob,
          width,
          height,
          format: format ?? "png",
        });
      }
    };
    workerInstance.onerror = () => {
      resetWorker("SVG Worker failed");
    };
    workerInstance.onmessageerror = () => {
      resetWorker("SVG Worker message deserialization failed");
    };
    return workerInstance;
  } catch {
    revokeWorkerBlobUrl();
    workerUnavailable = true;
    return null;
  }
};

/**
 * Rasterizes an SVG string off the main thread using the inline `OffscreenCanvas` Web Worker.
 */
const rasterizeWithInlineWorker = (
  svg: string,
  opts?: Options,
): Promise<SvgConversionResult> => {
  const worker = getSvgWorker();
  if (!worker) {
    return Promise.reject(new Error("SVG Worker unavailable"));
  }
  const {
    format,
    quality,
    scale,
    background,
    fit,
    width,
    height,
    maxCanvasDim,
    workerTimeout,
  } = parseOptions(opts);
  const timeoutMs =
    workerTimeout && workerTimeout > 0
      ? workerTimeout
      : DEFAULT_WORKER_TIMEOUT_MS;
  const id = nextWorkerReqId++;

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (pendingWorkerReqs.delete(id)) {
        reject(new Error(`SVG Worker timed out after ${timeoutMs}ms`));
      }
    }, timeoutMs);

    pendingWorkerReqs.set(id, {
      resolve: (res) => resolve({ ...res, scale }),
      reject,
      timer,
    });

    const msg: WorkerRequestMessage = {
      id,
      svg,
      format: format ?? "png",
      scale,
      quality,
      background,
      fit,
      width,
      height,
      maxCanvasDim,
    };
    worker.postMessage(msg);
  });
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

  if (!Number.isFinite(scale) || scale <= 0) {
    throw new RangeError(
      `[svgToBlob] scale must be a finite positive number, received ${scale}`,
    );
  }

  const svgBlob = new Blob([svg], { type: "image/svg+xml" });
  if (format === "svg") {
    return { blob: svgBlob, format };
  }

  if (rest.useWorker) {
    try {
      return await rasterizeWithInlineWorker(svg, opts);
    } catch {
      // Fallback to main-thread <canvas> when Worker/OffscreenCanvas SVG decode is unsupported or times out
    }
  }

  /**
   * Loads an SVG URL into an `Image`, draws it onto a `<canvas>`, and encodes the raster blob.
   */
  const rasterizeFromUrl = async (imgUrl: string): Promise<SvgConversionResult> => {
    const img = new Image();
    img.src = imgUrl;
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = rej;
    });

    const { width, height } = resolveDimensions(rest, img);

    const { w, h } = clampCanvasDimensions(
      width * scale,
      height * scale,
      rest.maxCanvasDim,
    );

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

    return encodeCanvasWithFallback(
      (mimeType) => canvasToBlob(canvas, mimeType, quality),
      format,
      w,
      h,
      scale,
      "svgToBlob",
    );
  };

  const imgUrl = URL.createObjectURL(svgBlob);
  try {
    return await rasterizeFromUrl(imgUrl);
  } catch (err) {
    if (!isSecurityError(err)) throw err;
    // Some WebKit/browser builds taint canvas for blob: SVG URLs; retry once with a data: URL
    try {
      return await rasterizeFromUrl(
        `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
      );
    } catch (retryErr) {
      throw isSecurityError(retryErr)
        ? createTaintedSvgError(retryErr)
        : retryErr;
    }
  } finally {
    URL.revokeObjectURL(imgUrl);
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

  if (!Number.isFinite(scale) || scale <= 0) {
    throw new RangeError(
      `[svgToBlobWorkerLogic] scale must be a finite positive number, received ${scale}`,
    );
  }

  const svgBlob = new Blob([svg], { type: "image/svg+xml" });
  if (format === "svg") {
    return { blob: svgBlob, format };
  }

  const imgBitmap = await createImageBitmap(svgBlob);

  try {
    const { width, height } = resolveDimensions(rest, imgBitmap);

    const { w, h } = clampCanvasDimensions(
      width * scale,
      height * scale,
      rest.maxCanvasDim,
    );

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

    return await encodeCanvasWithFallback(
      (mimeType) => canvas.convertToBlob({ type: mimeType, quality }),
      format,
      w,
      h,
      scale,
      "svgToBlobWorkerLogic",
    );
  } finally {
    imgBitmap.close?.();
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
