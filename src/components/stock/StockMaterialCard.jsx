import { Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { mm, money } from "@/lib/format";
import { cn } from "@/lib/utils";
import { levelOf } from "@/lib/stockLevels";

function LevelBadge({ level }) {
  if (level === "ok") return null;
  return (
    <span
      className={cn(
        "num rounded-[2px] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em]",
        level === "out" ? "bg-destructive/10 text-destructive" : "bg-signal-100 text-signal",
      )}
    >
      {level === "out" ? "Out" : "Low"}
    </span>
  );
}

export default function StockMaterialCard({ group, onQuantity, onRemove }) {
  const level = group.out > 0 ? "out" : group.low > 0 ? "low" : "ok";

  return (
    <section className="overflow-hidden rounded-[2px] border border-border bg-card">
      <div
        className={cn(
          "h-1 w-full",
          level === "out" ? "bg-destructive" : level === "low" ? "bg-signal" : "bg-transparent",
        )}
      />

      <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold tracking-tight text-ink">{group.material}</h2>
          <div className="num mt-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
            {group.rows.length} {group.rows.length === 1 ? "length" : "lengths"} ·{" "}
            {mm(group.bars)} bars · {money(group.value)} AED
          </div>
        </div>
        {level !== "ok" && (
          <span className="shrink-0">
            {group.out > 0 ? (
              <span className="num rounded-[2px] bg-destructive/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-destructive">
                Out
              </span>
            ) : (
              <span className="num rounded-[2px] bg-signal-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-signal">
                Low
              </span>
            )}
          </span>
        )}
      </header>

      <ul className="divide-y divide-border">
        {group.rows.map((row) => {
          const rowLevel = levelOf(row.quantity);
          const qty = Number(row.quantity || 0);
          const price = Number(row.price_per_unit || 0);

          return (
            <li key={row.id} className="flex items-center gap-3 px-4 py-2.5">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="num text-sm text-ink">{mm(row.length)} mm</span>
                  <LevelBadge level={rowLevel} />
                </div>
                <div className="num mt-0.5 truncate text-[10px] uppercase tracking-wider text-muted-foreground">
                  {row.location || "no rack"} · {money(price)} /bar · {money(qty * price)} value
                </div>
              </div>

              <Input
                defaultValue={row.quantity ?? 0}
                onBlur={(event) => onQuantity(row, event.target.value)}
                inputMode="numeric"
                aria-label={`Bars of ${mm(row.length)} mm`}
                className="num h-8 w-14 shrink-0 rounded-[2px] text-right text-xs"
              />

              <button
                type="button"
                onClick={() => onRemove(row)}
                className="shrink-0 text-muted-foreground transition-colors hover:text-destructive"
                aria-label="Delete stock"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}