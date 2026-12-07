export type ExportFormat = "png" | "jpeg" | "webp" | "svg";

export interface ExportStats {
  ms: number;
  sizeKb: string;
  width?: number;
  height?: number;
  actualFormat?: string;
}

export interface SvgInspection {
  dims: { width: number; height: number } | null;
  ratio: number | null;
  vb: { x: number; y: number; width: number; height: number } | null;
  colors: { fills: string[]; strokes: string[]; colors: string[] } | null;
  sanitizedSvg: string;
  error: string | null;
}

export const PRESETS: { id: string; label: string; svg: string }[] = [
  {
    id: "badge",
    label: "Vector Badge",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 120" width="240" height="120">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0f172a" />
      <stop offset="100%" stop-color="#1e3a8a" />
    </linearGradient>
  </defs>
  <rect x="8" y="8" width="224" height="104" rx="16" fill="url(#bg)" stroke="#38bdf8" stroke-width="2" />
  <circle cx="56" cy="60" r="24" fill="#38bdf8" />
  <path d="M46 60 L54 68 L68 52" fill="none" stroke="#0f172a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
  <text x="96" y="56" fill="#f8fafc" font-family="sans-serif" font-size="20" font-weight="bold">svg-fns</text>
  <text x="96" y="78" fill="#94a3b8" font-family="sans-serif" font-size="12">Tree-shakeable SVG</text>
</svg>`,
  },
  {
    id: "percent",
    label: "Responsive Chart (%)",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 160" width="100%" height="100%">
  <rect x="0" y="0" width="360" height="160" rx="12" fill="#f8fafc" stroke="#cbd5e1" />
  <rect x="24" y="28" width="180" height="24" rx="6" fill="#2563eb" />
  <rect x="24" y="68" width="260" height="24" rx="6" fill="#0ea5e9" />
  <rect x="24" y="108" width="130" height="24" rx="6" fill="#10b981" />
  <text x="214" y="45" fill="#0f172a" font-family="sans-serif" font-size="12">io (4.2 kB)</text>
  <text x="294" y="85" fill="#0f172a" font-family="sans-serif" font-size="12">layout</text>
  <text x="164" y="125" fill="#0f172a" font-family="sans-serif" font-size="12">svg2img</text>
</svg>`,
  },
  {
    id: "offcenter",
    label: "Uncropped Artboard",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220" width="320" height="220">
  <circle cx="210" cy="130" r="42" fill="#f59e0b" stroke="#b45309" stroke-width="3" />
  <rect x="145" y="105" width="48" height="48" rx="10" fill="#6366f1" />
</svg>`,
  },
];
