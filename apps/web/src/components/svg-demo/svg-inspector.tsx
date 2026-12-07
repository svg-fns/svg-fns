import type { SvgInspection } from "./presets";

export const SvgInspector = ({
  inspection,
}: {
  inspection: SvgInspection | null;
}) => (
  <div className="min-h-[240px] rounded-xl border border-border bg-muted/30 p-4 space-y-4 text-sm">
    <div className="grid grid-cols-3 gap-3">
      <div className="rounded-lg border border-border bg-card p-3">
        <div className="text-xs text-muted-foreground">Dimensions</div>
        <div className="font-mono font-semibold mt-1">
          {inspection?.dims
            ? `${Math.round(inspection.dims.width)} × ${Math.round(inspection.dims.height)}`
            : "—"}
        </div>
      </div>
      <div className="rounded-lg border border-border bg-card p-3">
        <div className="text-xs text-muted-foreground">Aspect Ratio</div>
        <div className="font-mono font-semibold mt-1">
          {inspection?.ratio ? inspection.ratio.toFixed(2) : "—"}
        </div>
      </div>
      <div className="rounded-lg border border-border bg-card p-3">
        <div className="text-xs text-muted-foreground">ViewBox</div>
        <div className="font-mono text-xs font-semibold mt-1 truncate">
          {inspection?.vb
            ? `${inspection.vb.x} ${inspection.vb.y} ${inspection.vb.width} ${inspection.vb.height}`
            : "none"}
        </div>
      </div>
    </div>
    <div>
      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
        Detected Colors ({inspection?.colors?.colors.length ?? 0})
      </div>
      <div className="flex flex-wrap gap-2">
        {inspection?.colors?.colors.map((color) => (
          <span
            key={color}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-mono"
          >
            <span
              className="w-3 h-3 rounded-full border border-border"
              style={{ backgroundColor: color }}
            />
            {color}
          </span>
        ))}
      </div>
    </div>
  </div>
);
