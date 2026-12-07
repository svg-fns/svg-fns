import { Check, Copy, Download } from "lucide-react";
import { Button } from "../ui/button";
import type { ExportFormat } from "./presets";

interface ExportControlsProps {
  format: ExportFormat;
  scale: number;
  useWorker: boolean;
  copied: boolean;
  disabled: boolean;
  onFormatChange: (format: ExportFormat) => void;
  onScaleChange: (scale: number) => void;
  onUseWorkerChange: (useWorker: boolean) => void;
  onCopyDataUrl: () => void;
  onExport: () => void;
}

export const ExportControls = ({
  format,
  scale,
  useWorker,
  copied,
  disabled,
  onFormatChange,
  onScaleChange,
  onUseWorkerChange,
  onCopyDataUrl,
  onExport,
}: ExportControlsProps) => (
  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border/60">
    <div className="flex flex-wrap items-center gap-3 text-xs">
      <select
        aria-label="Export format"
        value={format}
        onChange={(e) => onFormatChange(e.target.value as ExportFormat)}
        className="rounded-md border border-border bg-background px-2.5 py-1.5 font-medium"
      >
        <option value="png">PNG</option>
        <option value="jpeg">JPEG</option>
        <option value="webp">WebP</option>
        <option value="svg">SVG</option>
      </select>
      <select
        aria-label="Export scale"
        value={scale}
        onChange={(e) => onScaleChange(Number(e.target.value))}
        className="rounded-md border border-border bg-background px-2.5 py-1.5 font-medium"
      >
        <option value={1}>1x</option>
        <option value={2}>2x</option>
        <option value={3}>3x</option>
      </select>
      <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={useWorker}
          onChange={(e) => onUseWorkerChange(e.target.checked)}
          className="rounded border-border"
        />
        <span>Web Worker</span>
      </label>
    </div>

    <div className="flex gap-2">
      <Button
        size="sm"
        variant="outline"
        onClick={onCopyDataUrl}
        disabled={disabled}
      >
        {copied ? (
          <Check className="w-3.5 h-3.5 mr-1.5" />
        ) : (
          <Copy className="w-3.5 h-3.5 mr-1.5" />
        )}
        {copied ? "Copied" : "Copy Data URL"}
      </Button>
      <Button size="sm" onClick={onExport} disabled={disabled}>
        <Download className="w-3.5 h-3.5 mr-1.5" />
        Download
      </Button>
    </div>
  </div>
);
