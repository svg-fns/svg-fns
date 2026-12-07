import { RootProvider } from "fumadocs-ui/provider/next";
import type { Metadata } from "next";
import "./global.css";
import { Inter } from "next/font/google";
import { name } from "@/meta.json";

const inter = Inter({
  subsets: ["latin"],
});

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL
  ? process.env.NEXT_PUBLIC_SITE_URL.startsWith("http")
    ? process.env.NEXT_PUBLIC_SITE_URL
    : `https://${process.env.NEXT_PUBLIC_SITE_URL}`
  : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "https://svg-fns.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    template: `%s | ${name}`,
    default: `${name} — Lightweight, Tree-Shakeable SVG Utilities`,
  },
  description:
    "Modular, tree-shakeable utilities for parsing, inspecting, transforming, and rasterizing SVGs across browsers and Node.js.",
  keywords: [
    "svg",
    "svg-fns",
    "svg utilities",
    "svg parser",
    "svg2img",
    "svg layout",
    "typescript",
  ],
  openGraph: {
    type: "website",
    siteName: name,
    locale: "en_US",
    title: `${name} — Lightweight, Tree-Shakeable SVG Utilities`,
    description:
      "Modular, tree-shakeable utilities for working with SVGs in browsers and Node.js.",
  },
  twitter: {
    card: "summary_large_image",
    title: `${name} — Lightweight, Tree-Shakeable SVG Utilities`,
    description:
      "Modular, tree-shakeable utilities for working with SVGs in browsers and Node.js.",
  },
};

export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={inter.className} suppressHydrationWarning>
      <body className="flex flex-col min-h-screen">
        <RootProvider>{children}</RootProvider>
      </body>
    </html>
  );
}
