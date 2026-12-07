import { isValidColor } from "@svg-fns/utils";

/**
 * Shared helper to collect unique valid fill and stroke colors from an SVG element tree.
 */
export const collectSvgColors = (
  svg: SVGSVGElement,
  readColors: (el: SVGElement) => {
    fill: string | null;
    stroke: string | null;
  },
) => {
  const fills = new Set<string>();
  const strokes = new Set<string>();
  const elements = [svg, ...Array.from(svg.querySelectorAll<SVGElement>("*"))];

  for (const el of elements) {
    const { fill, stroke } = readColors(el);
    if (isValidColor(fill)) fills.add(fill);
    if (isValidColor(stroke)) strokes.add(stroke);
  }

  return {
    fills: [...fills],
    strokes: [...strokes],
    colors: [...new Set([...fills, ...strokes])],
  };
};
