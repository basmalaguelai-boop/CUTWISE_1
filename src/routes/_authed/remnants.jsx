import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/PageHeader";
import StatTile from "@/components/StatTile";
import RemnantForm from "@/components/remnants/RemnantForm";
import { base44 } from "@/api/base44Client";
import { dateTime, mm } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/remnants")({
  component: RemnantsPage,
  head: () => ({ meta: [{ title: "Remnants · CUTWISE" }] }),
});

const STATUS_STYLE = {
  available: "bg-ink text-paper",
  consumed: "bg-muted text-muted-foreground",
  scrapped: "bg-destructive/10 text-destructive",
};

function RemnantsPage() {
  const [items, setItems] = useState([]);
  const [stock, setStock] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [remnantPage, stockList] = await Promise.all([
      base44.entities.Remnant.list({ sort: "-created_date", limit: 500 }),
      base44.entities.Stock.list(),
    ]);
    setItems(remnantPage?.items || []);
    setStock(stockList || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const materials = useMemo(() => {
    const set = new Set(stock.map((item) => item.material));
    items.forEach((item) => set.add(item.material));
    return [...set].filter(Boolean).sort();
  }, [stock, items]);

  const available = items.filter((item) => item.status === "available");
  const availableMm = available.reduce((sum, item) => sum + Number(item.length || 0), 0);

  async function setStatus(item, status) {
    await base44.entities.Remnant.update(item.id, { status });
    load();
  }

  async function remove(item) {
    await base44.entities.Remnant.delete(item.id);
    toast.success("Remnant removed");
    load();
  }

  return (
    <div>
      <PageHeader
        eyebrow="Remnants"
        title="Offcut inventory"
        description="Every offcut long enough to keep lands here when a plan is confirmed. The optimizer consumes these pieces before it opens a new bar."
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Available pieces" value={mm(available.length)} unit="offcuts" emphasis />
        <StatTile label="Usable length" value={mm(availableMm)} unit="mm" />
        <StatTile label="Total logged" value={mm(items.length)} unit="pieces" />
        <StatTile
          label="Consumed"
          value={mm(items.filter((item) => item.status === "consumed").length)}
          unit="pieces"
        />
      </div>

      <div className="mb-5">
        <RemnantForm materials={materials} onSaved={load} />
      </div>

      <div className="overflow-hidden rounded-[2px] border border-border bg-card">
        <div className="hidden grid-cols-[minmax(0,1fr)_92px_minmax(0,140px)_92px_minmax(0,160px)_64px] gap-3 border-b border-border px-4 py-2 md:grid">
          <span className="microlabel text-muted-foreground">Material</span>
          <span className="microlabel text-right text-muted-foreground">Length</span>
          <span className="microlabel text-muted-foreground">Location</span>
          <span className="microlabel text-center text-muted-foreground">Status</span>
          <span className="microlabel text-muted-foreground">Source</span>
          <span />
        </div>

        {loading ? (
          <div className="flex items-center gap-2 px-4 py-8 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading remnants…
          </div>
        ) : !items.length ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            Nothing in the offcut rack yet. Confirm a plan and its keepable offcuts appear here.
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="grid grid-cols-[minmax(0,1fr)_72px_28px] items-center gap-3 border-b border-border px-4 py-2.5 last:border-b-0 md:grid-cols-[minmax(0,1fr)_92px_minmax(0,140px)_92px_minmax(0,160px)_64px]"
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-ink">{item.material}</div>
                <div className="num text-[10px] text-muted-foreground md:hidden">
                  {mm(item.length)} mm · {item.location || "no location"}
                </div>
              </div>
              <div className="num hidden text-right text-[12px] font-medium text-ink md:block">
                {mm(item.length)}
              </div>
              <div className="hidden truncate text-[11px] text-muted-foreground md:block">
                {item.location || "—"}
              </div>
              <div className="flex justify-start md:justify-center">
                <button
                  type="button"
                  onClick={() => setStatus(item, item.status === "available" ? "scrapped" : "available")}
                  className={cn(
                    "rounded-[2px] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.12em]",
                    STATUS_STYLE[item.status] || STATUS_STYLE.available,
                  )}
                  title={item.status === "available" ? "Mark as scrapped" : "Mark as available"}
                >
                  {item.status}
                </button>
              </div>
              <div className="num hidden truncate text-[10px] text-muted-foreground md:block">
                {item.note || dateTime(item.created_date)}
              </div>
              <button
                type="button"
                onClick={() => remove(item)}
                className="justify-self-end text-muted-foreground transition-colors hover:text-destructive"
                aria-label="Delete remnant"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}