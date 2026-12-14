import { useCallback, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Boxes, Loader2, Plus, ShoppingCart, Trash2, TriangleAlert } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import PlanGroups from "@/components/PlanGroups";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { base44 } from "@/api/base44Client";
import { mm, money, pct } from "@/lib/format";
import { cn } from "@/lib/utils";
import useSafeLoad from "@/hooks/useSafeLoad";
import { advisePurchase } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/buy")({
  component: BuyPage,
  head: () => ({ meta: [{ title: "Buy & cut · CUTWISE" }] }),
});

const BLANK_ROW = { length: "", quantity: "1" };

function BuyPage() {
  const advise = useServerFn(advisePurchase);

  const loader = useCallback(async () => {
    const page = await base44.entities.Stock.list({ sort: "material", limit: 500 });
    return page?.items || [];
  }, []);

  const { data, loading, error, reload } = useSafeLoad(loader);
  const stock = data || [];

  const materials = useMemo(
    () => [...new Set(stock.map((item) => item.material).filter(Boolean))].sort(),
    [stock],
  );

  const [material, setMaterial] = useState("");
  const [rows, setRows] = useState([{ ...BLANK_ROW }, { ...BLANK_ROW }]);
  const [kerf, setKerf] = useState("3");
  const [busy, setBusy] = useState(false);
  const [runError, setRunError] = useState("");
  const [result, setResult] = useState(null);

  const activeMaterial = material || materials[0] || "";
  const filled = rows.filter((row) => Number(row.length) > 0);

  const setRow = (index, key) => (event) =>
    setRows((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [key]: event.target.value } : row)),
    );

  const addRow = () => setRows((prev) => [...prev, { ...BLANK_ROW }]);
  const removeRow = (index) =>
    setRows((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));

  async function submit(event) {
    event.preventDefault();
    if (!activeMaterial || !filled.length) return;

    setBusy(true);
    setRunError("");
    setResult(null);

    try {
      const pieces = filled.map((row) => ({
        length: Number(row.length),
        quantity: Math.max(1, Math.round(Number(row.quantity) || 1)),
      }));
      const advice = await advise({
        data: {
          material: activeMaterial,
          pieces,
          kerf: Number(kerf) || 0,
          min_offcut: 300,
        },
      });
      setResult(advice);
    } catch (cause) {
      setRunError(cause?.message || "The store could not be checked. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const best = result?.best;

  return (
    <div>
      <PageHeader
        eyebrow="Before you buy"
        title="Which bar should you buy?"
        description="Type the sizes you need and CUTWISE checks every length in your store: it tells you the bar to buy, how many, and how to cut it so nothing is wasted."
      />

      {loading && !data ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Reading your store…
        </div>
      ) : error ? (
        <ErrorState title="Your store could not load" message={error} onRetry={reload} />
      ) : !stock.length ? (
        <EmptyState
          icon={Boxes}
          title="Your store is empty"
          message="Add the lengths you can buy to your store first, then this page can compare them."
        >
          <Button asChild size="sm" className="rounded-[2px] bg-ink text-paper hover:bg-ink/90">
            <Link to="/stock">Add stock</Link>
          </Button>
        </EmptyState>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start">
          <form onSubmit={submit} className="rounded-[2px] border border-border bg-card p-4">
            <h2 className="microlabel mb-4 text-muted-foreground">What do you need?</h2>

            <Label htmlFor="buy-material" className="text-xs font-medium text-ink">
              Material
            </Label>
            <select
              id="buy-material"
              value={activeMaterial}
              onChange={(event) => {
                setMaterial(event.target.value);
                setResult(null);
              }}
              className="mt-1.5 h-9 w-full rounded-[2px] border border-input bg-transparent px-2 text-sm text-ink"
            >
              {materials.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>

            <div className="mt-4 flex items-center justify-between">
              <span className="microlabel text-muted-foreground">Sizes you need</span>
              <span className="num text-[10px] text-muted-foreground">mm · qty</span>
            </div>

            <div className="mt-2 space-y-2">
              {rows.map((row, index) => (
                <div
                  key={index}
                  className="grid grid-cols-[minmax(0,1fr)_60px_28px] items-center gap-2"
                >
                  <Input
                    value={row.length}
                    onChange={setRow(index, "length")}
                    inputMode="numeric"
                    placeholder="Length"
                    aria-label="Length in mm"
                    className="num h-9 rounded-[2px] text-sm"
                  />
                  <Input
                    value={row.quantity}
                    onChange={setRow(index, "quantity")}
                    inputMode="numeric"
                    aria-label="Quantity"
                    className="num h-9 rounded-[2px] text-center text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => removeRow(index)}
                    className="justify-self-center text-muted-foreground transition-colors hover:text-destructive"
                    aria-label="Remove size"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={addRow}
              className="microlabel mt-2.5 flex items-center gap-1 text-muted-foreground transition-colors hover:text-ink"
            >
              <Plus className="h-3 w-3" strokeWidth={2.5} />
              Add a size
            </button>

            <div className="mt-4 border-t border-border pt-4">
              <Label htmlFor="buy-kerf" className="text-xs font-medium text-ink">
                Blade kerf (mm)
              </Label>
              <Input
                id="buy-kerf"
                value={kerf}
                onChange={(event) => setKerf(event.target.value)}
                inputMode="numeric"
                className="num mt-1.5 h-9 rounded-[2px] text-sm"
              />
            </div>

            <Button
              type="submit"
              disabled={busy || !activeMaterial || !filled.length}
              className="mt-4 w-full rounded-[2px] bg-signal text-white hover:bg-signal/90"
            >
              {busy ? (
                <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
              ) : (
                <ShoppingCart className="mr-2 h-3.5 w-3.5" strokeWidth={2.5} />
              )}
              {busy ? "Comparing lengths…" : "Tell me what to buy"}
            </Button>

            {runError && (
              <p className="mt-3 rounded-[2px] border border-destructive/40 bg-destructive/5 p-2.5 text-[11px] leading-relaxed text-destructive">
                {runError}
              </p>
            )}
          </form>

          <div className="min-w-0">
            {!result ? (
              <div className="rounded-[2px] border border-dashed border-border bg-card/50 px-5 py-14 text-center">
                <ShoppingCart
                  className="mx-auto h-5 w-5 text-muted-foreground"
                  strokeWidth={1.75}
                />
                <p className="mt-3 text-sm text-muted-foreground">
                  Add the sizes you need, then CUTWISE compares every length in your store.
                </p>
              </div>
            ) : !result.options.length ? (
              <div className="flex gap-2.5 rounded-[2px] border border-signal/40 bg-signal-50 p-4 text-xs leading-relaxed text-ink">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-signal" strokeWidth={2} />
                <span>
                  Your store has no {result.material} yet, so there is nothing to compare.{" "}
                  <Link to="/stock" className="underline decoration-signal/50 underline-offset-2">
                    Add a length
                  </Link>{" "}
                  and try again.
                </span>
              </div>
            ) : (
              <div className="space-y-4">
                <section className="overflow-hidden rounded-[2px] border border-border bg-card">
                  <div className="bg-ink px-5 py-4 text-paper">
                    <div className="microlabel text-paper/50">
                      {best.unplaced > 0 ? "Closest match" : "Buy this"}
                    </div>
                    <div className="mt-1 flex flex-wrap items-baseline gap-2">
                      <span className="num font-mono text-2xl font-semibold tracking-tight">
                        {best.bars} × {mm(best.length)} mm
                      </span>
                      <span className="truncate text-xs text-paper/55">{result.material}</span>
                    </div>
                    <div className="num mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-paper/70">
                      <span>AED {money(best.cost)}</span>
                      <span>{pct(best.yield_pct)}% of the bar used</span>
                      <span>{mm(best.offcut_mm)} mm offcut</span>
                    </div>
                  </div>

                  {best.unplaced > 0 && (
                    <div className="flex gap-2.5 border-b border-border bg-destructive/5 px-4 py-3 text-[11px] leading-relaxed text-ink">
                      <TriangleAlert
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-destructive"
                        strokeWidth={2}
                      />
                      <span>
                        {best.unplaced}{" "}
                        {best.unplaced === 1 ? "piece is" : "pieces are"} longer than any bar in
                        your store. Buy a longer length or split the piece.
                      </span>
                    </div>
                  )}

                  <div className="hidden grid-cols-[minmax(0,1fr)_70px_84px_78px] gap-3 border-b border-border px-4 py-2 sm:grid">
                    <span className="microlabel text-muted-foreground">Bar length</span>
                    <span className="microlabel text-right text-muted-foreground">Bars</span>
                    <span className="microlabel text-right text-muted-foreground">Cost</span>
                    <span className="microlabel text-right text-muted-foreground">Waste</span>
                  </div>

                  <ul className="divide-y divide-border">
                    {result.options.map((option, index) => (
                      <li
                        key={option.length}
                        className={cn(
                          "grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-4 py-2.5 sm:grid-cols-[minmax(0,1fr)_70px_84px_78px]",
                          index === 0 && "bg-signal-50/60",
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="num text-sm text-ink">{mm(option.length)} mm</span>
                          {index === 0 && (
                            <span className="num rounded-[2px] bg-signal px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-white">
                              Best
                            </span>
                          )}
                        </div>
                        <span className="num hidden text-right text-[11px] text-muted-foreground sm:block">
                          {option.bars}
                        </span>
                        <span className="num text-right text-[11px] text-muted-foreground">
                          {money(option.cost)}
                        </span>
                        <span
                          className={cn(
                            "num hidden text-right text-[11px] sm:block",
                            option.unplaced > 0 ? "text-destructive" : "text-muted-foreground",
                          )}
                        >
                          {option.unplaced > 0 ? "won't fit" : `${pct(100 - option.yield_pct)}%`}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="overflow-hidden rounded-[2px] border border-border bg-card">
                  <div className="border-b border-border px-4 py-2">
                    <span className="microlabel text-muted-foreground">How to cut it</span>
                  </div>
                  <PlanGroups
                    groups={best.groups}
                    kerf={Number(kerf) || 0}
                    emptyLabel="Nothing to place with this length."
                  />
                </section>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}