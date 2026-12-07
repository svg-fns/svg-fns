/**
 * Minimal structural interface for `@resvg/resvg-wasm` so custom or mocked
 * WASM instances can be injected without hard-bundling the `.wasm` binary.
 */
export interface ResvgWasmModule {
  initWasm: (moduleOrUrl?: unknown) => Promise<void>;
  Resvg: new (
    svg: string,
    options?: Record<string, unknown>,
  ) => {
    render: () => {
      asPng: () => Uint8Array;
      width?: number;
      height?: number;
      free?: () => void;
    };
    width?: number;
    height?: number;
    free?: () => void;
  };
}

/**
 * Configuration options for {@link svgToPngWasm} and {@link initResvgWasm}.
 */
export interface ResvgWasmOptions {
  /**
   * Optional `.wasm` binary, `WebAssembly.Module`, `Response`, or URL passed to `initWasm(...)`.
   * Omit if `initWasm` was already called by the host or to use the default CDN WASM.
   */
  wasm?: unknown;

  /**
   * Skip calling `initWasm` automatically (use when the host app initializes `@resvg/resvg-wasm` itself).
   * @default false
   */
  skipInit?: boolean;

  /**
   * Zoom scale factor applied when rasterizing (e.g. `2` for 2x DPI).
   * @default 1
   */
  scale?: number;

  /**
   * Optional background color (e.g. `"#ffffff"`).
   */
  background?: string;

  /**
   * Font file buffers (`.ttf` / `.otf`) made available inside WASM for SVG `<text>` elements.
   */
  fontBuffers?: Uint8Array[];

  /**
   * Skip fetching the default CDN font when `fontBuffers` is omitted.
   * @default false
   */
  skipDefaultFont?: boolean;

  /**
   * Whether `resvg` should attempt to load system fonts (Node.js only).
   * @default false
   */
  loadSystemFonts?: boolean;

  /** Default font family fallback passed to `resvg`. */
  defaultFontFamily?: string;

  /** Additional options forwarded to `new Resvg(svg, options)`. */
  resvgOptions?: Record<string, unknown>;

  /** Optional injected `@resvg/resvg-wasm` module (useful for testing or custom WASM builds). */
  resvg?: ResvgWasmModule;
}

/**
 * Result returned by {@link svgToPngWasm}.
 */
export interface ResvgRenderResult {
  /** Encoded PNG bytes. */
  data: Uint8Array;
  /** Rendered pixel width. */
  width: number;
  /** Rendered pixel height. */
  height: number;
}

const DEFAULT_WASM_CDN_URL =
  "https://unpkg.com/@resvg/resvg-wasm@2.6.2/index_bg.wasm";

const DEFAULT_FONT_CDN_URL =
  "https://cdn.jsdelivr.net/npm/roboto-font@0.1.0/fonts/Roboto/roboto-regular-webfont.ttf";

let cachedModulePromise: Promise<ResvgWasmModule> | null = null;
let wasmInitPromise: Promise<void> | null = null;
let cachedDefaultFontPromise: Promise<Uint8Array[]> | null = null;

/**
 * Reset cached WASM module, initialization promise, and default font buffers.
 * Primarily intended for unit tests or re-initializing with a different WASM binary.
 */
export const resetResvgWasmCache = (): void => {
  cachedModulePromise = null;
  wasmInitPromise = null;
  cachedDefaultFontPromise = null;
};

const getDefaultFontBuffers = async (
  options: ResvgWasmOptions,
): Promise<Uint8Array[] | undefined> => {
  if (options.fontBuffers) return options.fontBuffers;
  if (options.skipDefaultFont || options.resvg || typeof fetch !== "function") {
    return undefined;
  }
  if (!cachedDefaultFontPromise) {
    cachedDefaultFontPromise = fetch(DEFAULT_FONT_CDN_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((buf) => [new Uint8Array(buf)])
      .catch(() => {
        cachedDefaultFontPromise = null;
        return [];
      });
  }
  const buffers = await cachedDefaultFontPromise;
  return buffers.length > 0 ? buffers : undefined;
};

const initResvgModule = (
  mod: ResvgWasmModule,
  wasmInput: unknown,
): Promise<void> =>
  mod.initWasm(wasmInput).catch((err) => {
    if (!String(err).toLowerCase().includes("already initialized")) {
      throw err;
    }
  });

/**
 * Load and initialize `@resvg/resvg-wasm` once, caching both the module import
 * and the `initWasm` promise across calls.
 */
export const initResvgWasm = async (
  options: ResvgWasmOptions = {},
): Promise<ResvgWasmModule> => {
  if (options.resvg) {
    if (!options.skipInit) {
      await initResvgModule(options.resvg, options.wasm);
    }
    return options.resvg;
  }

  if (!cachedModulePromise) {
    const pkgName = "@resvg/resvg-wasm";
    cachedModulePromise = import(
      pkgName
    ) as unknown as Promise<ResvgWasmModule>;
  }
  const mod = await cachedModulePromise;

  if (!options.skipInit) {
    if (!wasmInitPromise) {
      wasmInitPromise = initResvgModule(
        mod,
        options.wasm ?? DEFAULT_WASM_CDN_URL,
      ).catch((err) => {
        wasmInitPromise = null;
        throw err;
      });
    }
    await wasmInitPromise;
  }

  return mod;
};

/**
 * Rasterize an SVG string to a PNG `Uint8Array` using `@resvg/resvg-wasm`.
 *
 * Works in browsers, Edge runtimes, Cloudflare Workers, and Node.js without native binaries.
 */
export const svgToPngWasm = async (
  svg: string,
  options: ResvgWasmOptions = {},
): Promise<ResvgRenderResult> => {
  const [mod, fontBuffers] = await Promise.all([
    initResvgWasm(options),
    getDefaultFontBuffers(options),
  ]);

  const scale = options.scale ?? 1;
  const resvgOpts: Record<string, unknown> = {
    ...(scale !== 1 ? { fitTo: { mode: "zoom", value: scale } } : {}),
    ...(options.background ? { background: options.background } : {}),
    font: {
      loadSystemFonts: options.loadSystemFonts ?? false,
      ...(options.defaultFontFamily
        ? { defaultFontFamily: options.defaultFontFamily }
        : {}),
      ...(fontBuffers ? { fontBuffers } : {}),
    },
    ...options.resvgOptions,
  };

  const instance = new mod.Resvg(svg, resvgOpts);
  let rendered: ReturnType<typeof instance.render> | undefined;

  try {
    rendered = instance.render();
    const data = rendered.asPng();
    const width = rendered.width ?? instance.width ?? 0;
    const height = rendered.height ?? instance.height ?? 0;
    return { data, width, height };
  } finally {
    rendered?.free?.();
    instance.free?.();
  }
};
