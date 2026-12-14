import { Fragment } from "react";
import { cn } from "@/lib/utils";

const PALETTE = [
  "#1F4E79",
  "#C1440E",
  "#4F6F52",
  "#8A6E2F",
  "#6B4E71",
  "#0F5C5C",
  "#A33B3B",
  "#3A4750",
];

export function colorFor(key) {
  if (!key) return PALETTE[7];
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) % 100000;
  }
  return PALETTE[hash % PALETTE.length];
}

/**
 * One stock bar / remnant drawn to scale: every cut is a coloured segment,
 * the blade kerf is a hairline between cuts, the offcut is hatched grey.
 */
export default function BarDiagram({ bar, kerf = 3 }) {
  const total = Number(bar.stock_length) || 1;
  const offcut = Math.max(0, Number(bar.offcut_mm) || 0);
  const cuts = bar.cuts || [];

  return (
    <div className="group">
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="num text-[11px] font-semibold text-ink">{bar.code}</span>
          <span
            className={cn(
              "rounded-[2px] px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em]",
              bar.source === "remnant"
                ? "bg-signal-50 text-signal ring-1 ring-inset ring-signal/30"
                : "bg-muted text-muted-foreground",
            )}
          >
            {bar.source === "remnant" ? "Remnant" : "Stock"}
          </span>
          <span className="num truncate text-[10px] text-muted-foreground">
            {Number(bar.stock_length).toLocaleString("en-US")} mm
          </span>
        </div>
        <div className="flex shrink-0 items-baseline gap-2">
          <span className="num text-[10px] text-muted-foreground">
            offcut {offcut.toLocaleString("en-US")} mm
          </span>
          {bar.keepable && (
            <span className="rounded-[2px] bg-ink px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-paper">
              keep
            </span>
          )}
        </div>
      </div>

      <div className="flex h-11 w-full overflow-hidden rounded-[2px] ring-1 ring-inset ring-ink/15">
        {cuts.map((cut, index) => {
          const share = cut.length / total;
          const color = cut.color || colorFor(cut.order_id || cut.order_name || cut.label);
          return (
            <Fragment key={`${bar.code}-${cut.id || index}`}>
              <div
                title={`${cut.label || "Cut"} · ${cut.length} mm${cut.order_name ? ` · ${cut.order_name}` : ""}`}
                className="flex min-w-0 items-center justify-center overflow-hidden"
                style={{ flexGrow: cut.length, flexBasis: 0, backgroundColor: color }}
              >
                {share > 0.07 && (
                  <span className="num px-1 text-[10px] font-medium text-white/95">
                    {cut.length.toLocaleString("en-US")}
                  </span>
                )}
              </div>
              {index < cuts.length - 1 && (
                <div
                  className="shrink-0 bg-ink"
                  style={{ flexGrow: kerf, flexBasis: 0, minWidth: 1 }}
                  title={`kerf ${kerf} mm`}
                />
              )}
            </Fragment>
          );
        })}
        {offcut > 0 && (
          <div
            className="hatch flex min-w-0 items-center justify-center bg-muted"
            style={{ flexGrow: offcut, flexBasis: 0 }}
            title={`offcut ${offcut} mm`}
          >
            {offcut / total > 0.09 && (
              <span className="num text-[10px] text-muted-foreground">
                {offcut.toLocaleString("en-US")}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}