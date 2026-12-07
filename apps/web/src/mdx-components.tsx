import defaultMdxComponents from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";
import type { CSSProperties } from "react";

const parseInlineStyle = (
  style: CSSProperties | string | undefined,
): CSSProperties | undefined => {
  if (typeof style !== "string") return style;
  const result: Record<string, string> = {};
  for (const decl of style.split(";")) {
    const colonIdx = decl.indexOf(":");
    if (colonIdx === -1) continue;
    const prop = decl
      .slice(0, colonIdx)
      .trim()
      .replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());
    const val = decl.slice(colonIdx + 1).trim();
    if (prop && val) result[prop] = val;
  }
  return result as CSSProperties;
};

const DefaultImg = defaultMdxComponents.img;

export function getMDXComponents(components?: MDXComponents): MDXComponents {
  return {
    ...defaultMdxComponents,
    img: ({ style, ...props }) => {
      const normalizedStyle = parseInlineStyle(style);
      return DefaultImg ? (
        <DefaultImg {...props} style={normalizedStyle} />
      ) : (
        // biome-ignore lint/performance/noImgElement: MDX HTML fallback
        <img alt="" {...props} style={normalizedStyle} />
      );
    },
    p: ({ style, ...props }) => (
      <p {...props} style={parseInlineStyle(style)} />
    ),
    ...components,
  };
}
