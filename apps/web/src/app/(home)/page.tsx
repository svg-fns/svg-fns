import type { Metadata } from "next";
import { Footer } from "../../components/footer";
import { Hero } from "../../components/hero";
import { PackageGrid } from "../../components/package-grid";
import { SvgDemo } from "../../components/svg-demo";

export const metadata: Metadata = {
  title: "SVG Fns — Lightweight, Tree-Shakeable SVG Utilities",
  description:
    "Modular, tree-shakeable utilities for parsing, inspecting, transforming, and rasterizing SVGs across browsers and Node.js.",
  openGraph: {
    title: "SVG Fns — Lightweight, Tree-Shakeable SVG Utilities",
    description:
      "Modular, tree-shakeable utilities for parsing, inspecting, transforming, and rasterizing SVGs across browsers and Node.js.",
  },
};

export default function HomePage() {
  return (
    <main className="flex flex-col flex-1 w-full bg-background text-foreground antialiased selection:bg-primary/30">
      <Hero />
      <SvgDemo />
      <PackageGrid />
      <Footer />
    </main>
  );
}
