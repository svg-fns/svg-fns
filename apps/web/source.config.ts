import { existsSync, readFileSync } from "node:fs";
import { sep } from "node:path";
import { remarkTypedocMdx } from "@turboforge/remark-typedoc-mdx";
import {
  defineConfig,
  defineDocs,
  frontmatterSchema,
  metaSchema,
} from "fumadocs-mdx/config";
import rehypeKatex from "rehype-katex";
import remarkMath from "remark-math";
import { z } from "zod";

const parseCssToEntries = (css: string): [string, string][] =>
  css
    .split(";")
    .map((decl) => {
      const idx = decl.indexOf(":");
      if (idx === -1) return null;
      const prop = decl
        .slice(0, idx)
        .trim()
        .replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());
      const val = decl.slice(idx + 1).trim();
      return prop && val ? ([prop, val] as [string, string]) : null;
    })
    .filter((entry): entry is [string, string] => entry !== null);

/**
 * Converts HTML string `style="..."` attributes on MDX JSX elements into
 * JSX object expressions (`style={{ ... }}`) so React 19 does not throw during SSR.
 */
const remarkFixInlineStyles = () => {
  const visit = (node: Record<string, unknown>) => {
    if (
      (node["type"] === "mdxJsxTextElement" ||
        node["type"] === "mdxJsxFlowElement") &&
      Array.isArray(node["attributes"])
    ) {
      for (const attr of node["attributes"] as Record<string, unknown>[]) {
        if (
          attr["type"] === "mdxJsxAttribute" &&
          attr["name"] === "style" &&
          typeof attr["value"] === "string"
        ) {
          const entries = parseCssToEntries(attr["value"]);
          const objExpr = {
            type: "ObjectExpression",
            properties: entries.map(([key, val]) => ({
              type: "Property",
              method: false,
              shorthand: false,
              computed: false,
              kind: "init",
              key: { type: "Identifier", name: key },
              value: { type: "Literal", value: val, raw: JSON.stringify(val) },
            })),
          };
          attr["value"] = {
            type: "mdxJsxAttributeValueExpression",
            value: `{${entries.map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(", ")}}`,
            data: {
              estree: {
                type: "Program",
                sourceType: "module",
                body: [{ type: "ExpressionStatement", expression: objExpr }],
              },
            },
          };
        }
      }
    }
    if (Array.isArray(node["children"])) {
      for (const child of node["children"] as Record<string, unknown>[]) {
        visit(child);
      }
    }
  };

  return (tree: Record<string, unknown>) => {
    visit(tree);
  };
};

// You can customise Zod schemas for frontmatter and `meta.json` here
// see https://fumadocs.dev/docs/mdx/collections
export const docs = defineDocs({
  dir: "content/docs",
  docs: {
    schema: (ctx) => {
      const { path } = ctx;
      const normalizedPath = path.replaceAll("\\", "/");

      return z
        .object({})
        .loose()
        .transform((data) => {
          const jsonPath = (
            normalizedPath.includes("/api/")
              ? path.replace(/[\\/]api[\\/]/, `${sep}.meta${sep}`)
              : path
          ).replace(/\.mdx?$/, ".json");

          if (existsSync(jsonPath)) {
            const content = readFileSync(jsonPath, "utf-8");
            const metadata = JSON.parse(content);

            return {
              ...data,
              ...metadata,
            };
          }

          return data;
        })
        .pipe(
          frontmatterSchema.extend({
            editURL: z.string().optional(),
            commitHash: z.string().optional(),
            lastModified: z.iso.date().optional().or(z.string().optional()),
          }),
        );
    },
    postprocess: {
      includeProcessedMarkdown: true,
    },
  },
  meta: {
    schema: metaSchema,
  },
});

export default defineConfig({
  mdxOptions: {
    remarkPlugins: [
      remarkMath,
      remarkFixInlineStyles,
      [remarkTypedocMdx, { normalizeSignatures: false }],
    ],
    rehypePlugins: (v) => [rehypeKatex, ...v],
  },
});
