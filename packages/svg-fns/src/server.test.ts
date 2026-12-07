import { describe, expect, it } from "vitest";
import * as svgFnsServer from "./server";

describe("svg-fns server umbrella exports", () => {
  it("re-exports server-side SVG utilities", () => {
    expect(typeof svgFnsServer.parseSvgServer).toBe("function");
    expect(typeof svgFnsServer.serializeSvgServer).toBe("function");
    expect(typeof svgFnsServer.getSvgBBox).toBe("function");
    expect(typeof svgFnsServer.getSvgColorsNode).toBe("function");
    expect(typeof svgFnsServer.svgToBuffer).toBe("function");
    expect(typeof svgFnsServer.svgToDataUrlServer).toBe("function");
  });
});
