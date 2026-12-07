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

  it("initializes injected WASM module and renders SVG to PNG", async () => {
    const freeRendered = vi.fn();
    const freeInstance = vi.fn();
    const pngBytes = new Uint8Array([137, 80, 78, 71]);
    const initWasm = vi.fn().mockResolvedValue(undefined);
    const ctorSpy = vi.fn();

    class MockResvg {
      constructor(svg: string, opts?: Record<string, unknown>) {
        ctorSpy(svg, opts);
      }
      render() {
        return {
          asPng: () => pngBytes,
          width: 200,
          height: 100,
          free: freeRendered,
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
    });

    expect(initWasm).toHaveBeenCalledTimes(1);
    expect(ctorSpy).toHaveBeenCalledWith(
      "<svg/>",
      expect.objectContaining({
        fitTo: { mode: "zoom", value: 2 },
        background: "#ffffff",
        font: { loadSystemFonts: false },
      }),
    );
    expect(res).toEqual({ data: pngBytes, width: 200, height: 100 });
    expect(freeRendered).toHaveBeenCalledTimes(1);
    expect(freeInstance).toHaveBeenCalledTimes(1);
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
});
