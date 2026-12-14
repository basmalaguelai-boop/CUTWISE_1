import { cn } from "@/lib/utils";

/**
 * Big, numbers-first readout tile.
 */
export default function StatTile({ label, value, unit, hint, emphasis = false, className }) {
  return (
    <div
      className={cn(
        "relative flex min-w-0 flex-col justify-between overflow-hidden rounded-[2px] border p-4",
        emphasis
          ? "border-ink bg-ink text-paper"
          : "border-border bg-card text-ink",
        className,
      )}
    >
      <div
        className={cn(
          "microlabel",
          emphasis ? "text-paper/45" : "text-muted-foreground",
        )}
      >
        {label}
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span
          className={cn(
            "num truncate text-[26px] font-semibold leading-none sm:text-[32px]",
            emphasis ? "text-paper" : "text-ink",
          )}
        >
          {value}
        </span>
        {unit && (
          <span
            className={cn(
              "font-mono text-[11px] uppercase tracking-wider",
              emphasis ? "text-paper/45" : "text-muted-foreground",
            )}
          >
            {unit}
          </span>
        )}
      </div>
      {hint && (
        <div
          className={cn(
            "mt-2 truncate font-mono text-[10px] tracking-wide",
            emphasis ? "text-paper/40" : "text-muted-foreground/80",
          )}
        >
          {hint}
        </div>
      )}
    </div>
  );
}