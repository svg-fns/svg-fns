import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  initResvgWasm,
  type ResvgWasmModule,
  resetResvgWasmCache,
  svgToPngWasm,
} from "./resvg-wasm";

describe("@svg-fns/resvg-wasm", () => {
  beforeEach(() => {
    resetResvgWasmCache();
  });

  it("initializes injected WASM module once per instance, copies PNG bytes, and merges font options", async () => {
    const freeRendered = vi.fn();
    const freeInstance = vi.fn();
    const rawPng = new Uint8Array([137, 80, 78, 71]);
    const initWasm = vi.fn().mockResolvedValue(undefined);
    const ctorSpy = vi.fn();

    class MockResvg {
      constructor(svg: string, opts?: Record<string, unknown>) {
        ctorSpy(svg, opts);
      }
      render() {
        return {
          asPng: () => rawPng,
          width: 200,
          height: 100,
          free: () => {
            rawPng.fill(0);
            freeRendered();
          },
        };
      }
      free() {
        freeInstance();
      }
    }

    const mockMod: ResvgWasmModule = {
      initWasm,
      Resvg: MockResvg as unknown as ResvgWasmModule["Resvg"],
    };

    const res = await svgToPngWasm("<svg/>", {
      resvg: mockMod,
      scale: 2,
      background: "#ffffff",
      skipDefaultFont: true,
      resvgOptions: {
        font: { sansSerifFamily: "Inter" },
      },
    });

    // Second call with the same module reuses WeakMap init promise
    await initResvgWasm({ resvg: mockMod });

    expect(initWasm).toHaveBeenCalledTimes(1);
    expect(ctorSpy).toHaveBeenCalledWith(
      "<svg/>",
      expect.objectContaining({
        fitTo: { mode: "zoom", value: 2 },
        background: "#ffffff",
        font: { loadSystemFonts: false, sansSerifFamily: "Inter" },
      }),
    );
    // Returned bytes remain intact even after rendered.free() mutates underlying buffer
    expect(res.data).toEqual(new Uint8Array([137, 80, 78, 71]));
    expect(res.width).toBe(200);
    expect(res.height).toBe(100);
    expect(freeRendered).toHaveBeenCalledTimes(1);
    expect(freeInstance).toHaveBeenCalledTimes(1);
  });

  it("rejects non-positive or non-finite scale values", async () => {
    for (const badScale of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      await expect(svgToPngWasm("<svg/>", { scale: badScale })).rejects.toThrow(
        RangeError,
      );
    }
  });

  it("skips initWasm when skipInit is true and ignores already-initialized errors", async () => {
    const initWasm = vi
      .fn()
      .mockRejectedValueOnce(new Error("Already initialized"));
    const mockMod: ResvgWasmModule = {
      initWasm,
      Resvg: vi.fn() as unknown as ResvgWasmModule["Resvg"],
    };

    await expect(initResvgWasm({ resvg: mockMod })).resolves.toBe(mockMod);
    await initResvgWasm({ resvg: mockMod, skipInit: true });
    expect(initWasm).toHaveBeenCalledTimes(1);
  });

  it("rethrows unexpected initWasm errors and still frees instance on render failure", async () => {
    const badMod: ResvgWasmModule = {
      initWasm: vi.fn().mockRejectedValue(new Error("WASM load failed")),
      Resvg: vi.fn() as unknown as ResvgWasmModule["Resvg"],
    };
    await expect(initResvgWasm({ resvg: badMod })).rejects.toThrow(
      "WASM load failed",
    );

    const freeInstance = vi.fn();
    class ThrowingResvg {
      render() {
        throw new Error("Invalid SVG");
      }
      free() {
        freeInstance();
      }
    }

    const throwingMod: ResvgWasmModule = {
      initWasm: vi.fn().mockResolvedValue(undefined),
      Resvg: ThrowingResvg as unknown as ResvgWasmModule["Resvg"],
    };

    await expect(
      svgToPngWasm("<bad/>", { resvg: throwingMod, skipDefaultFont: true }),
    ).rejects.toThrow("Invalid SVG");
    expect(freeInstance).toHaveBeenCalledTimes(1);
  });

  it("falls back to instance dimensions and forwards explicit fontBuffers and defaultFontFamily", async () => {
    const ctorSpy = vi.fn();
    class FallbackDimResvg {
      width = 320;
      height = 180;
      constructor(svg: string, opts?: Record<string, unknown>) {
        ctorSpy(svg, opts);
      }
      render() {
        return { asPng: () => new Uint8Array([1, 2, 3]) };
      }
    }

    const mod: ResvgWasmModule = {
      initWasm: vi.fn().mockResolvedValue(undefined),
      Resvg: FallbackDimResvg as unknown as ResvgWasmModule["Resvg"],
    };
    const customFont = new Uint8Array([0, 1, 0, 0]);
    const res = await svgToPngWasm("<svg/>", {
      resvg: mod,
      fontBuffers: [customFont],
      defaultFontFamily: "Roboto",
      loadSystemFonts: true,
    });

    expect(res).toEqual({
      data: new Uint8Array([1, 2, 3]),
      width: 320,
      height: 180,
    });
    expect(ctorSpy).toHaveBeenCalledWith(
      "<svg/>",
      expect.objectContaining({
        font: {
          loadSystemFonts: true,
          defaultFontFamily: "Roboto",
          fontBuffers: [customFont],
        },
      }),
    );
  });
});
