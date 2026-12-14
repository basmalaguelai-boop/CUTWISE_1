import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/PageHeader";
import StatTile from "@/components/StatTile";
import StockForm from "@/components/stock/StockForm";
import { Input } from "@/components/ui/input";
import { base44 } from "@/api/base44Client";
import { mm, money } from "@/lib/format";

export const Route = createFileRoute("/_authed/stock")({
  component: StockPage,
  head: () => ({ meta: [{ title: "Stock · CUTWISE" }] }),
});

function StockPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const page = await base44.entities.Stock.list({ sort: "material", limit: 500 });
    setItems(page?.items || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const materials = useMemo(
    () => [...new Set(items.map((item) => item.material))].filter(Boolean),
    [items],
  );
  const totalBars = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const totalMm = items.reduce(
    (sum, item) => sum + Number(item.quantity || 0) * Number(item.length || 0),
    0,
  );
  const totalValue = items.reduce(
    (sum, item) => sum + Number(item.quantity || 0) * Number(item.price_per_unit || 0),
    0,
  );

  async function saveQuantity(item, value) {
    const quantity = Math.max(0, Math.round(Number(value) || 0));
    if (quantity === Number(item.quantity || 0)) return;
    await base44.entities.Stock.update(item.id, { quantity });
    load();
  }

  async function remove(item) {
    await base44.entities.Stock.delete(item.id);
    toast.success("Stock removed");
    load();
  }

  return (
    <div>
      <PageHeader
        eyebrow="Stock"
        title="What's on the rack"
        description="Bars you can cut from, with their length, count and price. The optimizer picks the shortest bar that fits before it buys a longer one."
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Bars on hand" value={mm(totalBars)} unit="bars" emphasis />
        <StatTile label="Total length" value={mm(totalMm)} unit="mm" />
        <StatTile label="Rack value" value={money(totalValue)} unit="AED" />
        <StatTile label="Stock types" value={mm(items.length)} unit="rows" />
      </div>

      <div className="mb-5">
        <StockForm materials={materials} onSaved={load} />
      </div>

      <div className="overflow-hidden rounded-[2px] border border-border bg-card">
        <div className="hidden grid-cols-[minmax(0,1fr)_100px_88px_100px_100px_minmax(0,120px)_32px] gap-3 border-b border-border px-4 py-2 md:grid">
          <span className="microlabel text-muted-foreground">Material</span>
          <span className="microlabel text-right text-muted-foreground">Length</span>
          <span className="microlabel text-right text-muted-foreground">Bars</span>
          <span className="microlabel text-right text-muted-foreground">Price</span>
          <span className="microlabel text-right text-muted-foreground">Value</span>
          <span className="microlabel text-muted-foreground">Location</span>
          <span />
        </div>

        {loading ? (
          <div className="flex items-center gap-2 px-4 py-8 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading stock…
          </div>
        ) : !items.length ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            No stock yet. Add your first bar above, or load the demo workshop from the planner.
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="grid grid-cols-[minmax(0,1fr)_64px_28px] items-center gap-3 border-b border-border px-4 py-2.5 last:border-b-0 md:grid-cols-[minmax(0,1fr)_100px_88px_100px_100px_minmax(0,120px)_32px]"
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-ink">{item.material}</div>
                <div className="num text-[10px] uppercase tracking-wider text-muted-foreground md:hidden">
                  {item.length} mm · {money(item.price_per_unit)} per bar
                </div>
              </div>
              <div className="num hidden text-right text-[12px] text-muted-foreground md:block">
                {mm(item.length)}
              </div>
              <div className="flex items-center justify-end">
                <Input
                  defaultValue={item.quantity ?? 0}
                  onBlur={(event) => saveQuantity(item, event.target.value)}
                  inputMode="numeric"
                  className="num h-8 w-16 rounded-[2px] text-right text-xs"
                />
              </div>
              <div className="num hidden text-right text-[12px] text-muted-foreground md:block">
                {money(item.price_per_unit)}
              </div>
              <div className="num hidden text-right text-[12px] text-ink md:block">
                {money(Number(item.quantity || 0) * Number(item.price_per_unit || 0))}
              </div>
              <div className="hidden truncate text-[11px] text-muted-foreground md:block">
                {item.location || "—"}
              </div>
              <button
                type="button"
                onClick={() => remove(item)}
                className="justify-self-end text-muted-foreground transition-colors hover:text-destructive"
                aria-label="Delete stock"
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