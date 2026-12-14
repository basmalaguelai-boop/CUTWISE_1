import { Search, TriangleAlert } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export default function StockFilters({
  query,
  onQuery,
  materials = [],
  material,
  onMaterial,
  onlyAlerts,
  onOnlyAlerts,
  alertCount = 0,
}) {
  const chips = [{ key: "all", label: "All materials" }, ...materials.map((m) => ({ key: m, label: m }))];

  return (
    <div className="mb-4 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[180px] flex-1">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
            strokeWidth={2}
          />
          <Input
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            placeholder="Search material or rack"
            className="h-9 rounded-[2px] pl-8 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={() => onOnlyAlerts(!onlyAlerts)}
          className={cn(
            "flex h-9 shrink-0 items-center gap-1.5 rounded-[2px] border px-3 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors",
            onlyAlerts
              ? "border-signal bg-signal text-white"
              : "border-border text-muted-foreground hover:text-ink",
          )}
        >
          <TriangleAlert className="h-3 w-3" strokeWidth={2.5} />
          Needs reorder{alertCount ? ` (${alertCount})` : ""}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            onClick={() => onMaterial(chip.key)}
            className={cn(
              "max-w-[220px] truncate rounded-[2px] border px-2.5 py-1 text-[11px] transition-colors",
              material === chip.key
                ? "border-ink bg-ink text-paper"
                : "border-border text-muted-foreground hover:text-ink",
            )}
          >
            {chip.label}
          </button>
        ))}
      </div>
    </div>
  );
}