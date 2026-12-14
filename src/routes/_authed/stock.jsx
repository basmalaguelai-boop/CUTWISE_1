import { useCallback, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Boxes, Loader2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/PageHeader";
import StatTile from "@/components/StatTile";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import DemoWorkshopButton from "@/components/DemoWorkshopButton";
import StockForm from "@/components/stock/StockForm";
import StockFilters from "@/components/stock/StockFilters";
import StockMaterialCard from "@/components/stock/StockMaterialCard";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { mm, money } from "@/lib/format";
import { levelOf, LOW_STOCK } from "@/lib/stockLevels";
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

  const [query, setQuery] = useState("");
  const [material, setMaterial] = useState("all");
  const [onlyAlerts, setOnlyAlerts] = useState(false);

  const groups = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      const key = item.material || "Unnamed material";
      if (!map.has(key)) {
        map.set(key, { material: key, rows: [], bars: 0, value: 0, out: 0, low: 0, alert: false });
      }
      const group = map.get(key);
      const qty = Number(item.quantity || 0);
      group.rows.push(item);
      group.bars += qty;
      group.value += qty * Number(item.price_per_unit || 0);
      const level = levelOf(qty);
      if (level === "out") group.out += 1;
      if (level === "low") group.low += 1;
    }
    for (const group of map.values()) {
      group.rows.sort((a, b) => Number(b.length || 0) - Number(a.length || 0));
      group.alert = group.out > 0 || group.low > 0;
    }
    return [...map.values()].sort((a, b) => a.material.localeCompare(b.material));
  }, [items]);

  const materials = groups.map((group) => group.material);

  const totals = useMemo(
    () =>
      items.reduce(
        (acc, item) => {
          const qty = Number(item.quantity || 0);
          acc.bars += qty;
          acc.length += qty * Number(item.length || 0);
          acc.value += qty * Number(item.price_per_unit || 0);
          return acc;
        },
        { bars: 0, length: 0, value: 0 },
      ),
    [items],
  );

  const alertLines = useMemo(
    () => items.filter((item) => levelOf(item.quantity) !== "ok"),
    [items],
  );
  const outCount = alertLines.filter((item) => levelOf(item.quantity) === "out").length;
  const lowCount = alertLines.length - outCount;

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return groups.filter((group) => {
      if (onlyAlerts && !group.alert) return false;
      if (material !== "all" && group.material !== material) return false;
      if (!needle) return true;
      return (
        group.material.toLowerCase().includes(needle) ||
        group.rows.some((row) => (row.location || "").toLowerCase().includes(needle))
      );
    });
  }, [groups, query, material, onlyAlerts]);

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
        title="Your store"
        description="Every bar you keep, grouped by material. Anything at three bars or fewer is flagged before a job runs out mid-cut."
        actions={
          <>
            <DemoWorkshopButton onLoaded={reload} label="Sample workshop" />
            <Button asChild size="sm" variant="outline" className="rounded-[2px]">
              <Link to="/buy">
                Which bar to buy
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" strokeWidth={2.5} />
              </Link>
            </Button>
          </>
        }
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
            <StatTile label="Bars on hand" value={mm(totals.bars)} unit="bars" emphasis />
            <StatTile label="Total length" value={mm(totals.length)} unit="mm" />
            <StatTile label="Rack value" value={money(totals.value)} unit="AED" />
            <StatTile
              label="Needs reorder"
              value={mm(alertLines.length)}
              unit="lines"
              hint={`${outCount} out · ${lowCount} low`}
            />
          </div>

          {alertLines.length > 0 && (
            <div className="mb-5 flex flex-wrap items-center gap-3 rounded-[2px] border border-signal/40 bg-signal-50 px-4 py-3">
              <TriangleAlert className="h-4 w-4 shrink-0 text-signal" strokeWidth={2} />
              <div className="min-w-0 flex-1 text-xs leading-relaxed text-ink">
                {outCount > 0 && (
                  <span>
                    <strong className="num">{outCount}</strong>{" "}
                    {outCount === 1 ? "line is" : "lines are"} out of stock
                  </span>
                )}
                {outCount > 0 && lowCount > 0 && <span className="text-muted-foreground"> · </span>}
                {lowCount > 0 && (
                  <span>
                    <strong className="num">{lowCount}</strong> running low ({LOW_STOCK} bars or
                    fewer)
                  </span>
                )}
              </div>
              {!onlyAlerts && (
                <button
                  type="button"
                  onClick={() => setOnlyAlerts(true)}
                  className="microlabel flex shrink-0 items-center gap-1 text-ink transition-colors hover:text-signal"
                >
                  Show them
                  <ArrowRight className="h-3 w-3" strokeWidth={2.5} />
                </button>
              )}
            </div>
          )}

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
            <>
              <StockFilters
                query={query}
                onQuery={setQuery}
                materials={materials}
                material={material}
                onMaterial={setMaterial}
                onlyAlerts={onlyAlerts}
                onOnlyAlerts={setOnlyAlerts}
                alertCount={alertLines.length}
              />

              {!visible.length ? (
                <div className="rounded-[2px] border border-border bg-card px-4 py-10 text-center">
                  <p className="text-sm text-muted-foreground">
                    Nothing matches that filter.
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-3 rounded-[2px]"
                    onClick={() => {
                      setQuery("");
                      setMaterial("all");
                      setOnlyAlerts(false);
                    }}
                  >
                    Clear filters
                  </Button>
                </div>
              ) : (
                <div className="grid gap-3 xl:grid-cols-2">
                  {visible.map((group) => (
                    <StockMaterialCard
                      key={group.material}
                      group={group}
                      onQuantity={saveQuantity}
                      onRemove={remove}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}