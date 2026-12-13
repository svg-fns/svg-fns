/** biome-ignore-all lint/suspicious/noExplicitAny: test file */
import { describe, expect, it, vi } from "vitest";
import { svgToBlob, svgToBlobWorkerLogic, svgToDataUrl } from "./client";

const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50">
  <rect width="50" height="50" fill="red"/>
</svg>`;

describe.concurrent("svgToBlob (client)", () => {
  it("returns SVG blob if format is svg", async () => {
    const result = await svgToBlob(SAMPLE_SVG, { format: "svg" });
    expect(result.blob).toBeInstanceOf(Blob);
    expect(result.width).toBeUndefined();
    expect(result.height).toBeUndefined();
  });

  it("returns raster blob with width/height/scale", async () => {
    const result = await svgToBlob(SAMPLE_SVG, {
      format: "png",
      width: 100,
      height: 50,
      scale: 2,
    });
    expect(result.blob).toBeInstanceOf(Blob);
    expect(result.width).toBe(200);
    expect(result.height).toBe(100);
    expect(result.scale).toBe(2);
  });

  it("applies background fill", async () => {
    const result = await svgToBlob(SAMPLE_SVG, {
      format: "jpeg",
      background: "#000",
    });
    expect(result.blob?.type).toBe("image/jpeg");
  });

  it("handles different formats", async () => {
    const formats = ["png", "jpeg", "webp"] as const;
    for (const format of formats) {
      const result = await svgToBlob(SAMPLE_SVG, { format });
      expect(result.blob).toBeInstanceOf(Blob);
      expect(result.format).toBe(format);
    }
  });

  it("handles quality parameter", async () => {
    const result = await svgToBlob(SAMPLE_SVG, {
      format: "jpeg",
      quality: 0.5,
    });
    expect(result.blob).toBeInstanceOf(Blob);
  });

  it("handles scale without explicit dimensions", async () => {
    const result = await svgToBlob(SAMPLE_SVG, {
      format: "png",
      scale: 3,
    });
    expect(result.blob).toBeInstanceOf(Blob);
    expect(result.scale).toBe(3);
  });

  it.each(["fill", "cover", "contain", "inside", "outside"])(
    "renders correctly with fit=%s",
    async (fit) => {
      const result = await svgToBlob(SAMPLE_SVG, {
        format: "png",
        width: 80,
        height: 40,
        // @ts-expect-error -- it should be Fit but string
        fit,
      });
      expect(result.blob).toBeInstanceOf(Blob);
    },
  );

  it("handles missing dimensions with fit modes", async () => {
    const result = await svgToBlob(SAMPLE_SVG, {
      format: "png",
      fit: "contain",
    });
    expect(result.blob).toBeInstanceOf(Blob);
  });

  it("handles only width specified", async () => {
    const result = await svgToBlob(SAMPLE_SVG, {
      format: "png",
      width: 100,
    });
    expect(result.blob).toBeInstanceOf(Blob);
    expect(result.width).toBe(100);
  });

  it("handles only height specified", async () => {
    const result = await svgToBlob(SAMPLE_SVG, {
      format: "png",
      height: 80,
    });
    expect(result.blob).toBeInstanceOf(Blob);
    expect(result.height).toBe(80);
  });
});

describe("svgToDataUrl", () => {
  it("produces valid base64 dataUrl", async () => {
    const result = await svgToDataUrl(SAMPLE_SVG, { format: "png" });
    expect(result.dataUrl?.startsWith("data:image/png;base64,")).toBe(true);
  });

  it("returns dataUrl for SVG format", async () => {
    const result = await svgToDataUrl(SAMPLE_SVG, { format: "svg" });
    expect(result.dataUrl?.startsWith("data:image/svg+xml;base64,")).toBe(true);
  });

  it("includes blob in result", async () => {
    const result = await svgToDataUrl(SAMPLE_SVG, { format: "png" });
    expect(result.blob).toBeInstanceOf(Blob);
    expect(result.dataUrl).toBeDefined();
  });

  it("handles different formats for dataUrl", async () => {
    const formats = ["png", "jpeg", "svg"] as const;
    for (const format of formats) {
      const result = await svgToDataUrl(SAMPLE_SVG, { format });
      expect(result.dataUrl).toBeDefined();
      expect(result.format).toBe(format);
    }
  });

  it("clamps dimensions to maxCanvasDim and falls back when worker is unavailable", async () => {
    const res = await svgToBlob(SAMPLE_SVG, {
      format: "png",
      width: 8000,
      height: 4000,
      maxCanvasDim: 2048,
      useWorker: true,
    });
    expect(res.width).toBe(2048);
    expect(res.height).toBe(1024);
    expect(res.blob).toBeInstanceOf(Blob);
  });

  it("rejects non-positive or non-finite scale values", async () => {
    await expect(
      svgToBlob(SAMPLE_SVG, { format: "png", scale: 0 }),
    ).rejects.toThrow(RangeError);
    await expect(
      svgToBlob(SAMPLE_SVG, { format: "png", scale: -2 }),
    ).rejects.toThrow(RangeError);
  });

  it("revokes object URL even when Image loading fails and handles null 2d context", async () => {
    const revokeSpy = vi.spyOn(URL, "revokeObjectURL");
    const OrigImage = globalThis.Image;
    globalThis.Image = class {
      onload: (() => void) | null = null;
      onerror: ((err?: unknown) => void) | null = null;
      set src(_val: string) {
        setTimeout(() => this.onerror?.(new Error("decode failed")), 0);
      }
    } as unknown as typeof Image;

    try {
      await expect(svgToBlob(SAMPLE_SVG, { format: "png" })).rejects.toThrow();
      expect(revokeSpy).toHaveBeenCalled();
    } finally {
      globalThis.Image = OrigImage;
      revokeSpy.mockRestore();
    }

    const origGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = vi.fn(
      () => null,
    ) as unknown as typeof origGetContext;
    try {
      await expect(svgToBlob(SAMPLE_SVG, { format: "png" })).rejects.toThrow(
        "Canvas context not available",
      );
    } finally {
      HTMLCanvasElement.prototype.getContext = origGetContext;
    }
  });

  it("closes ImageBitmap in svgToBlobWorkerLogic even when convertToBlob throws", async () => {
    const closeSpy = vi.fn();
    const origCreateImageBitmap = globalThis.createImageBitmap;
    globalThis.createImageBitmap = vi
      .fn()
      .mockResolvedValue({ width: 100, height: 100, close: closeSpy });
    const OrigOffscreen = globalThis.OffscreenCanvas;
    globalThis.OffscreenCanvas = class {
      getContext() {
        return { fillRect: vi.fn(), drawImage: vi.fn() };
      }
      convertToBlob() {
        return Promise.reject(new Error("encode error"));
      }
    } as unknown as typeof OffscreenCanvas;

    try {
      const res = await svgToBlobWorkerLogic({
        svg: SAMPLE_SVG,
        opts: { format: "webp", background: "#fff" },
      }).catch((err: unknown) => err);
      expect(res).toBeInstanceOf(Error);
      expect(closeSpy).toHaveBeenCalledTimes(1);
    } finally {
      globalThis.OffscreenCanvas = OrigOffscreen;
      globalThis.createImageBitmap = origCreateImageBitmap;
    }
  });

  it("retries with data URL when blob URL triggers SecurityError on toBlob", async () => {
    const origToBlob = HTMLCanvasElement.prototype.toBlob;
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    let calls = 0;
    HTMLCanvasElement.prototype.toBlob = function (cb, type, quality) {
      calls++;
      if (calls === 1) {
        const err = new Error(
          "Failed to execute 'toBlob' on 'HTMLCanvasElement': tainted canvas may not be exported",
        );
        err.name = "SecurityError";
        throw err;
      }
      return origToBlob.call(this, cb, type, quality);
    };

    try {
      const res = await svgToBlob(SAMPLE_SVG, {
        format: "png",
        useWorker: false,
      });
      expect(res.blob).toBeInstanceOf(Blob);
      expect(calls).toBe(2);
      expect(warnSpy).not.toHaveBeenCalled();
    } finally {
      HTMLCanvasElement.prototype.toBlob = origToBlob;
      warnSpy.mockRestore();
    }
  });

  it("throws descriptive SecurityError when tainted canvas persists on data URL", async () => {
    const origToBlob = HTMLCanvasElement.prototype.toBlob;
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    HTMLCanvasElement.prototype.toBlob = () => {
      const err = new Error(
        "Failed to execute 'toBlob' on 'HTMLCanvasElement': tainted canvas may not be exported",
      );
      err.name = "SecurityError";
      throw err;
    };

    try {
      const err = await svgToBlob(SAMPLE_SVG, {
        format: "webp",
        useWorker: false,
      }).catch((e: unknown) => e);
      expect(err).toBeInstanceOf(Error);
      expect((err as Error).name).toBe("SecurityError");
      expect((err as Error).message).toContain("@svg-fns/resvg-wasm");
      expect(warnSpy).not.toHaveBeenCalled();
    } finally {
      HTMLCanvasElement.prototype.toBlob = origToBlob;
      warnSpy.mockRestore();
    }
  });
});
