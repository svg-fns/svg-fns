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
   * Optional `.wasm` binary (`ArrayBuffer | Uint8Array`), `WebAssembly.Module`, `Response`, `URL`,
   * or URL string passed to `initWasm(...)`. Note: `@resvg/resvg-wasm` can only be initialized
   * once per runtime; subsequent calls reuse the existing initialization for that module instance.
   */
  wasm?: unknown;

  /**
   * Skip calling `initWasm` automatically (use when the host app initializes `@resvg/resvg-wasm` itself).
   * @default false
   */
  skipInit?: boolean;

  /**
   * Zoom scale factor applied when rasterizing (must be a finite positive number, e.g. `2` for 2x DPI).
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

  /** Additional options forwarded to `new Resvg(svg, options)` (`font` is merged shallowly). */
  resvgOptions?: Record<string, unknown>;

  /** Optional injected `@resvg/resvg-wasm` module (useful for testing or custom WASM builds). */
  resvg?: ResvgWasmModule;
}

/**
 * Result returned by {@link svgToPngWasm}.
 */
export interface ResvgRenderResult {
  /** Encoded PNG bytes (copied out of WASM linear memory). */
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
let wasmInitByModule = new WeakMap<ResvgWasmModule, Promise<void>>();
let cachedDefaultFontPromise: Promise<Uint8Array[]> | null = null;

/**
 * Reset cached module import, per-module init map, and default font buffers.
 *
 * @internal Intended for unit tests using isolated/mocked module instances;
 * resetting does not undo `wasm-bindgen` state on an already-initialized real WASM module.
 */
export const resetResvgWasmCache = (): void => {
  cachedModulePromise = null;
  wasmInitByModule = new WeakMap<ResvgWasmModule, Promise<void>>();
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

const initResvgModuleOnce = (
  mod: ResvgWasmModule,
  wasmInput: unknown,
): Promise<void> => {
  const existing = wasmInitByModule.get(mod);
  if (existing) return existing;

  const initPromise = mod.initWasm(wasmInput).catch((err) => {
    if (!String(err).toLowerCase().includes("already initialized")) {
      wasmInitByModule.delete(mod);
      throw err;
    }
  });

  wasmInitByModule.set(mod, initPromise);
  return initPromise;
};

/**
 * Load and initialize `@resvg/resvg-wasm` once per module instance, caching both
 * the module import and per-module `initWasm` promise across concurrent calls.
 */
export const initResvgWasm = async (
  options: ResvgWasmOptions = {},
): Promise<ResvgWasmModule> => {
  let mod: ResvgWasmModule;

  if (options.resvg) {
    mod = options.resvg;
  } else {
    if (!cachedModulePromise) {
      const pkgName = "@resvg/resvg-wasm";
      cachedModulePromise = import(
        pkgName
      ) as unknown as Promise<ResvgWasmModule>;
    }
    mod = await cachedModulePromise;
  }

  if (!options.skipInit) {
    await initResvgModuleOnce(
      mod,
      options.wasm ?? (options.resvg ? undefined : DEFAULT_WASM_CDN_URL),
    );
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
  const scale = options.scale ?? 1;
  if (!Number.isFinite(scale) || scale <= 0) {
    throw new RangeError(
      `[svgToPngWasm] scale must be a finite positive number, received ${scale}`,
    );
  }

  const [mod, fontBuffers] = await Promise.all([
    initResvgWasm(options),
    getDefaultFontBuffers(options),
  ]);

  const { font: extraFont, ...restResvgOptions } = options.resvgOptions ?? {};
  const resvgOpts: Record<string, unknown> = {
    ...(scale !== 1 ? { fitTo: { mode: "zoom", value: scale } } : {}),
    ...(options.background ? { background: options.background } : {}),
    ...restResvgOptions,
    font: {
      loadSystemFonts: options.loadSystemFonts ?? false,
      ...(options.defaultFontFamily
        ? { defaultFontFamily: options.defaultFontFamily }
        : {}),
      ...(fontBuffers ? { fontBuffers } : {}),
      ...(typeof extraFont === "object" && extraFont !== null
        ? (extraFont as Record<string, unknown>)
        : {}),
    },
  };

  const instance = new mod.Resvg(svg, resvgOpts);
  let rendered: ReturnType<typeof instance.render> | undefined;

  try {
    rendered = instance.render();
    // Copy out of WASM linear memory before freeing the rendered object
    const data = new Uint8Array(rendered.asPng());
    const width = rendered.width ?? instance.width ?? 0;
    const height = rendered.height ?? instance.height ?? 0;
    return { data, width, height };
  } finally {
    rendered?.free?.();
    instance.free?.();
  }
};
