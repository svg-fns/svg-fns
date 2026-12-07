import { Crop, RotateCcw, Ruler } from "lucide-react";
import { Button } from "../ui/button";
import { PRESETS } from "./presets";

interface DemoToolbarProps {
  presetId: string;
  onSelectPreset: (id: string, svg: string) => void;
  onNormalize: () => void;
  onTightlyCrop: () => void;
  onReset: () => void;
}

export const DemoToolbar = ({
  presetId,
  onSelectPreset,
  onNormalize,
  onTightlyCrop,
  onReset,
}: DemoToolbarProps) => (
  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-border/60">
    <div className="flex flex-wrap gap-2">
      {PRESETS.map((p) => (
        <Button
          key={p.id}
          size="sm"
          variant={presetId === p.id ? "default" : "outline"}
          onClick={() => onSelectPreset(p.id, p.svg)}
        >
          {p.label}
        </Button>
      ))}
    </div>
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="outline" onClick={onNormalize}>
        <Ruler className="w-3.5 h-3.5 mr-1.5" />
        Normalize % → px
      </Button>
      <Button size="sm" variant="outline" onClick={onTightlyCrop}>
        <Crop className="w-3.5 h-3.5 mr-1.5" />
        Tightly Crop
      </Button>
      <Button size="sm" variant="ghost" onClick={onReset}>
        <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
        Reset
      </Button>
    </div>
  </div>
);
