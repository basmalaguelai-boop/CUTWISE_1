import { useCallback, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Boxes, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/PageHeader";
import StatTile from "@/components/StatTile";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import DemoWorkshopButton from "@/components/DemoWorkshopButton";
import StockForm from "@/components/stock/StockForm";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { mm, money } from "@/lib/format";
import useSafeLoad from "@/hooks/useSafeLoad";

export const Route = createFileRoute("/_authed/stock")({
  component: StockPage,
  head: () => ({ meta: [{ title: "Stock · CUTWISE" }] }),
});

function focusStockForm() {
  const node = document.getElementById("stock-form");
  node?.scrollIntoView({ behavior: "smooth", block: "center" });
  node?.querySelector("input")?.focus();
}

function StockPage() {
  const loader = useCallback(async () => {
    const page = await base44.entities.Stock.list({ sort: "material", limit: 500 });
    return page?.items || [];
  }, []);

  const { data, loading, error, reload } = useSafeLoad(loader);
  const items = data || [];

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
    reload();
  }

  async function remove(item) {
    await base44.entities.Stock.delete(item.id);
    toast.success("Stock removed");
    reload();
  }

  return (
    <div>
      <PageHeader
        eyebrow="Step 1 · Stock"
        title="What's on the rack"
        description="Tell us what you have: the bars and sheets in the workshop, with their length, count and price. The optimizer picks the shortest bar that fits before it buys a longer one."
        actions={<DemoWorkshopButton onLoaded={reload} label="Sample workshop" />}
      />

      {loading && !data ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading stock…
        </div>
      ) : error ? (
        <ErrorState title="Stock could not load" message={error} onRetry={reload} />
      ) : (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile label="Bars on hand" value={mm(totalBars)} unit="bars" emphasis />
            <StatTile label="Total length" value={mm(totalMm)} unit="mm" />
            <StatTile label="Rack value" value={money(totalValue)} unit="AED" />
            <StatTile label="Stock types" value={mm(items.length)} unit="rows" />
          </div>

          <div id="stock-form" className="mb-5">
            <StockForm materials={materials} onSaved={reload} />
          </div>

          {!items.length ? (
            <EmptyState
              icon={Boxes}
              title="No stock yet"
              message="Add the bars or sheets you have in the workshop."
            >
              <Button
                size="sm"
                className="rounded-[2px] bg-ink text-paper hover:bg-ink/90"
                onClick={focusStockForm}
              >
                Add stock
              </Button>
              <DemoWorkshopButton onLoaded={reload} label="Try with sample workshop" />
            </EmptyState>
          ) : (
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

              {items.map((item) => (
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
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}