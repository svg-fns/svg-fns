// io.test.ts
/** biome-ignore-all lint/suspicious/noExplicitAny: Unit tests */
import { describe, expect, it } from "vitest";
import { parseSvg, serializeSvg, unsafeParseSvg } from "./client";

// Vitest + JSDOM: simulates browser environment
describe("@svg-fns/io (browser)", () => {
  const svgString = `<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><circle cx="5" cy="5" r="5"/></svg>`;

  it("parses SVG safely", () => {
    const el = parseSvg(svgString);
    expect(el.tagName).toBe("svg");
    expect(el.querySelector("circle")).toBeTruthy();
  });

  it("throws on invalid SVG (safe mode)", () => {
    expect(() => parseSvg("<div></div>")).toThrow(/Invalid SVG/);
  });

  it("parses SVG unsafely and sanitizes by default", () => {
    const dirty = `<svg><script>alert(1)</script><circle cx="5" cy="5" r="5" onload="evil()"/></svg>`;
    const el = unsafeParseSvg(dirty, {});
    expect(el.querySelector("script")).toBeNull(); // removed
    expect(el.querySelector("circle")?.getAttribute("onload")).toBeNull(); // stripped
  });

  it("sanitizes scripts, event handlers, and dangerous URIs in safe mode by default", () => {
    const dirty = `<svg xmlns="http://www.w3.org/2000/svg" onload="evil()"><script>alert(1)</script><iframe src="https://evil.example"></iframe><a href="javascript:alert(1)"><circle cx="5" cy="5" r="5" onClick="evil()"/></a><set attributeName="href" to="javascript:alert(1)"/><foreignObject><div>hi</div></foreignObject></svg>`;
    const el = parseSvg(dirty, { removeForeignObject: true });
    expect(el.getAttribute("onload")).toBeNull();
    expect(el.querySelector("script")).toBeNull();
    expect(el.querySelector("iframe")).toBeNull();
    expect(el.querySelector("a")?.getAttribute("href")).toBeNull();
    expect(el.querySelector("circle")?.getAttribute("onClick")).toBeNull();
    expect(el.querySelector("set")).toBeNull();
    expect(el.querySelector("foreignObject")).toBeNull();
  });

  it("allows disabling sanitization when explicitly configured", () => {
    const dirty = `<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><circle cx="5" cy="5" r="5" onload="ok()"/></svg>`;
    const el = parseSvg(dirty, {
      removeScripts: false,
      removeEventHandlers: false,
    });
    expect(el.querySelector("script")).toBeTruthy();
    expect(el.querySelector("circle")?.getAttribute("onload")).toBe("ok()");
  });

  it("throws on invalid SVG in unsafeParseSvg", () => {
    expect(() => unsafeParseSvg("<div></div>", {})).toThrow(/Invalid SVG/);
  });

  it("serializes SVG back to string", () => {
    const el = parseSvg(svgString);
    const out = serializeSvg(el);
    expect(out).toContain("<svg");
    expect(out).toContain("circle");
  });
});
