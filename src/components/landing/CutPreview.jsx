import { cn } from "@/lib/utils";
import { mm } from "@/lib/format";

const BARS = [
  { code: "B01", length: 6000, cuts: [1480, 980, 610, 1480, 980, 300] },
  { code: "B02", length: 6000, cuts: [1240, 760, 1240, 760, 1320] },
  { code: "R01", length: 1240, cuts: [610, 610] },
];

const TONES = ["bg-signal", "bg-steel", "bg-ink/75", "bg-chart-2", "bg-chart-3", "bg-signal/70"];

export default function CutPreview() {
  return (
    <div className="rounded-[2px] border border-border bg-card p-4 shadow-sm">
      <div className="mb-3 flex items-baseline justify-between border-b border-border pb-2">
        <span className="microlabel text-muted-foreground">Cutting plan</span>
        <span className="num text-[10px] uppercase tracking-wider text-muted-foreground">
          3 bars · 12 cuts
        </span>
      </div>

      <div className="space-y-3">
        {BARS.map((bar) => {
          const used = bar.cuts.reduce((sum, cut) => sum + cut, 0);
          const offcut = bar.length - used;
          return (
            <div key={bar.code}>
              <div className="mb-1 flex items-baseline justify-between">
                <span className="num text-[10px] uppercase tracking-wider text-muted-foreground">
                  {bar.code}
                </span>
                <span className="num text-[10px] text-muted-foreground">
                  {mm(offcut)} mm offcut
                </span>
              </div>
              <div className="flex h-6 w-full overflow-hidden rounded-[1px] border border-border">
                {bar.cuts.map((cut, index) => (
                  <div
                    key={index}
                    className={cn("h-full border-r border-card/70", TONES[index % TONES.length])}
                    style={{ width: `${(cut / bar.length) * 100}%` }}
                  />
                ))}
                <div className="hatch h-full flex-1 bg-muted" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-end justify-between border-t border-border pt-3">
        <span className="microlabel text-muted-foreground">Bar yield</span>
        <span className="num font-mono text-lg font-semibold tracking-tight text-ink">93.4%</span>
      </div>
    </div>
  );
}