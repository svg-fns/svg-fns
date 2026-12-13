"use client";

import { Eye, Palette, Sparkles } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  downloadSvg,
  ensureSvgPixelDimensions,
  getSvgAspectRatio,
  getSvgColors,
  getSvgDimensions,
  getViewBox,
  parseSvg,
  serializeSvg,
  svgToDataUrl,
  tightlyCropSvg,
} from "svg-fns";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { DemoToolbar } from "./demo-toolbar";
import { ExportControls } from "./export-controls";
import {
  type ExportFormat,
  type ExportStats,
  PRESETS,
  type SvgInspection,
} from "./presets";
import { SvgInspector } from "./svg-inspector";

export const SvgDemo = () => {
  const [presetId, setPresetId] = useState("badge");
  const [svgCode, setSvgCode] = useState(PRESETS[0].svg);
  const [format, setFormat] = useState<ExportFormat>("png");
  const [scale, setScale] = useState(2);
  const [useWorker, setUseWorker] = useState(true);
  const [activeTab, setActiveTab] = useState<"preview" | "inspect">("preview");
  const [copied, setCopied] = useState(false);
  const [exportStats, setExportStats] = useState<ExportStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");

  const inspection = useMemo<SvgInspection | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const el = parseSvg(svgCode, {
        removeScripts: true,
        removeEventHandlers: true,
        removeForeignObject: true,
      });
      return {
        dims: getSvgDimensions(el),
        ratio: getSvgAspectRatio(el),
        vb: getViewBox(el),
        colors: getSvgColors(el),
        sanitizedSvg: serializeSvg(el),
        error: null,
      };
    } catch (err) {
      return {
        dims: null,
        ratio: null,
        vb: null,
        colors: null,
        sanitizedSvg: "",
        error: err instanceof Error ? err.message : "Invalid SVG",
      };
    }
  }, [svgCode]);

  useEffect(() => {
    setError(inspection?.error ?? null);
  }, [inspection]);

  useEffect(() => {
    if (!inspection?.sanitizedSvg) {
      setPreviewUrl("");
      return;
    }
    const blob = new Blob([inspection.sanitizedSvg], {
      type: "image/svg+xml",
    });
    const url = URL.createObjectURL(blob);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [inspection?.sanitizedSvg]);

  const handleTightlyCrop = () => {
    try {
      const svgEl = parseSvg(svgCode, {
        removeScripts: true,
        removeEventHandlers: true,
        removeForeignObject: true,
      });
      const iframe = document.createElement("iframe");
      iframe.setAttribute("sandbox", "allow-same-origin");
      iframe.style.cssText =
        "position:absolute;visibility:hidden;pointer-events:none;left:-9999px;top:-9999px;width:0;height:0;border:0;";
      document.body.appendChild(iframe);
      try {
        const targetDoc = iframe.contentDocument;
        if (!targetDoc?.body) {
          throw new Error("Unable to create isolated SVG measurement host");
        }
        const mountedSvg = targetDoc.importNode(svgEl, true);
        targetDoc.body.appendChild(mountedSvg);
        tightlyCropSvg(mountedSvg, {
          padding: 8,
          stripStyle: true,
          round: true,
        });
        setSvgCode(serializeSvg(mountedSvg));
      } finally {
        iframe.remove();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to crop SVG");
    }
  };

  const runExportAction = useCallback(
    async (
      action: (opts: {
        format: ExportFormat;
        scale: number;
        useWorker: boolean;
        background?: string;
      }) => Promise<{
        blob?: Blob;
        dataUrl?: string;
        width?: number;
        height?: number;
        format: string;
      }>,
      onSuccess?: (res: { dataUrl?: string }) => Promise<void> | void,
    ) => {
      try {
        setError(null);
        const start = performance.now();
        const res = await action({
          format,
          scale,
          useWorker,
          background: format === "jpeg" ? "#ffffff" : undefined,
        });
        await onSuccess?.(res);
        setExportStats({
          ms: Math.round(performance.now() - start),
          sizeKb: res.blob ? (res.blob.size / 1024).toFixed(1) : "0.0",
          width: res.width,
          height: res.height,
          actualFormat: res.format,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Operation failed");
      }
    },
    [format, scale, useWorker],
  );

  const handleExport = useCallback(
    () =>
      runExportAction((opts) =>
        downloadSvg(svgCode, `svg-fns-demo.${format}`, opts),
      ),
    [runExportAction, svgCode, format],
  );

  const handleCopyDataUrl = useCallback(
    () =>
      runExportAction(
        (opts) => svgToDataUrl(svgCode, opts),
        async (res) => {
          if (res.dataUrl) {
            await navigator.clipboard.writeText(res.dataUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }
        },
      ),
    [runExportAction, svgCode],
  );

  return (
    <section className="py-20 bg-muted/20 border-y border-border/40">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="text-center mb-10">
          <div className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary mb-4">
            <Sparkles className="w-3.5 h-3.5 mr-1.5" />
            Interactive SVG Playground
          </div>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground mb-3">
            Try svg-fns Live in Your Browser
          </h2>
          <p className="text-muted-foreground text-base md:text-lg max-w-2xl mx-auto">
            Edit SVG markup, normalize percentage dimensions, tightly crop
            viewBoxes, inspect colors, and rasterize via{" "}
            <code>OffscreenCanvas</code> Workers.
          </p>
        </div>

        <Card className="p-4 md:p-6 border-border/60 bg-card shadow-sm">
          <DemoToolbar
            presetId={presetId}
            onSelectPreset={(id, svg) => {
              setPresetId(id);
              setSvgCode(svg);
              setExportStats(null);
            }}
            onNormalize={() =>
              setSvgCode((prev) => ensureSvgPixelDimensions(prev))
            }
            onTightlyCrop={handleTightlyCrop}
            onReset={() => {
              const preset =
                PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
              setSvgCode(preset.svg);
              setExportStats(null);
            }}
          />

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="flex flex-col">
              <label
                htmlFor="svg-source-editor"
                className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2"
              >
                SVG Source ({new Blob([svgCode]).size} bytes)
              </label>
              <textarea
                id="svg-source-editor"
                value={svgCode}
                onChange={(e) => setSvgCode(e.target.value)}
                spellCheck={false}
                className="w-full min-h-[300px] rounded-xl border border-border bg-muted/40 p-4 font-mono text-xs leading-relaxed text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <div className="flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={activeTab === "preview" ? "default" : "ghost"}
                    onClick={() => setActiveTab("preview")}
                  >
                    <Eye className="w-3.5 h-3.5 mr-1.5" />
                    Preview &amp; Export
                  </Button>
                  <Button
                    size="sm"
                    variant={activeTab === "inspect" ? "default" : "ghost"}
                    onClick={() => setActiveTab("inspect")}
                  >
                    <Palette className="w-3.5 h-3.5 mr-1.5" />
                    Inspector
                  </Button>
                </div>
                {exportStats && (
                  <span className="text-xs text-muted-foreground font-mono">
                    {exportStats.actualFormat?.toUpperCase()} ·{" "}
                    {exportStats.sizeKb} kB · {exportStats.ms} ms
                  </span>
                )}
              </div>

              {error ? (
                <div className="min-h-[240px] rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive flex items-center justify-center">
                  {error}
                </div>
              ) : activeTab === "preview" ? (
                <div className="min-h-[240px] rounded-xl border border-border bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] p-6 flex items-center justify-center overflow-auto">
                  {previewUrl && (
                    // biome-ignore lint/performance/noImgElement: dynamic blob URL preview
                    <img
                      src={previewUrl}
                      alt="SVG preview"
                      className="max-w-full max-h-[260px] object-contain"
                    />
                  )}
                </div>
              ) : (
                <SvgInspector inspection={inspection} />
              )}

              <ExportControls
                format={format}
                scale={scale}
                useWorker={useWorker}
                copied={copied}
                disabled={Boolean(error)}
                onFormatChange={setFormat}
                onScaleChange={setScale}
                onUseWorkerChange={setUseWorker}
                onCopyDataUrl={handleCopyDataUrl}
                onExport={handleExport}
              />
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
};
