import { describe, expect, it } from "vitest";
import * as svgFns from "./index";

describe("svg-fns umbrella exports", () => {
  it("re-exports core utilities from all client subpackages", () => {
    expect(typeof svgFns.parseSvg).toBe("function");
    expect(typeof svgFns.getSvgDimensions).toBe("function");
    expect(typeof svgFns.tightlyCropSvg).toBe("function");
    expect(typeof svgFns.ensureSvgPixelDimensions).toBe("function");
    expect(typeof svgFns.measureSvgFontScale).toBe("function");
    expect(typeof svgFns.polarToCartesian).toBe("function");
    expect(typeof svgFns.svgToBlob).toBe("function");
    expect(typeof svgFns.isValidColor).toBe("function");
  });
});
