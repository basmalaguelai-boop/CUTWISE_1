import { mm } from "@/lib/format";

/**
 * Bars per material, naive above optimized, drawn on a shared scale.
 */
export default function CompareBars({ rows = [] }) {
  if (!rows.length) return null;
  const max = Math.max(1, ...rows.flatMap((row) => [row.naive, row.opt]));

  return (
    <div className="space-y-4 p-4">
      {rows.map((row) => (
        <div key={row.material}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <span className="truncate text-[12px] text-ink">{row.material}</span>
            <span className="num shrink-0 text-[10px] uppercase tracking-wider text-muted-foreground">
              {mm(row.naive)} → {mm(row.opt)} bars
            </span>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="microlabel w-11 shrink-0 text-muted-foreground">naive</span>
              <div className="h-3 flex-1 bg-muted">
                <div
                  className="h-full bg-ink/25"
                  style={{ width: `${(row.naive / max) * 100}%` }}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="microlabel w-11 shrink-0 text-muted-foreground">optim</span>
              <div className="h-3 flex-1 bg-muted">
                <div
                  className="h-full bg-signal"
                  style={{ width: `${(row.opt / max) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}