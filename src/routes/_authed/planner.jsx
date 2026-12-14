import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowRight, Loader2, Play, Scissors, TriangleAlert } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import DemoWorkshopButton from "@/components/DemoWorkshopButton";
import HelpTip from "@/components/HelpTip";
import { colorFor } from "@/components/BarDiagram";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { base44 } from "@/api/base44Client";
import { runOptimization } from "@/lib/server-fns";
import { groupByOrder, loadAllCuts } from "@/lib/loadCuts";
import { mm } from "@/lib/format";
import { cn } from "@/lib/utils";
import useSafeLoad from "@/hooks/useSafeLoad";

export const Route = createFileRoute("/_authed/planner")({
  component: PlanCutsPage,
  head: () => ({ meta: [{ title: "Plan cuts · CUTWISE" }] }),
});

function PlanCutsPage() {
  const navigate = useNavigate();
  const runFn = useServerFn(runOptimization);

  const [selected, setSelected] = useState([]);
  const [kerf, setKerf] = useState("3");
  const [minOffcut, setMinOffcut] = useState("300");
  const [useRemnants, setUseRemnants] = useState(true);
  const [running, setRunning] = useState(false);
  const [hint, setHint] = useState(false);

  const loader = useCallback(async () => {
    const [orderPage, stockList, remnantList, cuts] = await Promise.all([
      base44.entities.Order.filter({ status: "open" }, { sort: "-created_date", limit: 300 }),
      base44.entities.Stock.list(),
      base44.entities.Remnant.filter({ status: "available" }),
      loadAllCuts(base44.entities.Cut),
    ]);
    return {
      orders: orderPage?.items || [],
      stock: stockList || [],
      remnants: remnantList || [],
      cutsByOrder: groupByOrder(cuts),
    };
  }, []);

  const { data, loading, error, reload } = useSafeLoad(loader);

  const orders = data?.orders || [];
  const stock = data?.stock || [];
  const remnants = data?.remnants || [];
  const cutsByOrder = data?.cutsByOrder || {};

  useEffect(() => {
    if (!data) return;
    const ids = data.orders.map((order) => order.id);
    setSelected((prev) => {
      const kept = prev.filter((id) => ids.includes(id));
      return kept.length ? kept : ids;
    });
  }, [data]);

  const remnantMm = useMemo(
    () => remnants.reduce((sum, item) => sum + Number(item.length || 0), 0),
    [remnants],
  );

  const pieceCount = orders
    .filter((order) => selected.includes(order.id))
    .reduce(
      (sum, order) =>
        sum + (cutsByOrder[order.id] || []).reduce((s, cut) => s + Number(cut.quantity || 0), 0),
      0,
    );

  const toggle = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  async function handleRun() {
    if (!selected.length || running) return;
    setRunning(true);
    try {
      const result = await runFn({
        data: {
          order_ids: selected,
          kerf: Number(kerf) || 0,
          min_offcut: Number(minOffcut) || 0,
          use_remnants: useRemnants,
        },
      });
      navigate({ to: "/plans/$planId", params: { planId: result.plan_id } });
    } catch (err) {
      toast.error(err?.message || "The optimizer could not run");
      setRunning(false);
    }
  }

  function scrollToRun(attempt = 0) {
    const node = document.getElementById("run-optimizer");
    if (node) {
      node.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (attempt < 20) setTimeout(() => scrollToRun(attempt + 1), 150);
  }

  async function handleDemoLoaded() {
    setHint(true);
    await reload();
    scrollToRun();
    setTimeout(() => setHint(false), 14000);
  }

  const renderRunButton = (withId = false) => (
    <Button
      id={withId ? "run-optimizer" : undefined}
      className="rounded-[2px] bg-signal text-white hover:bg-signal/90"
      onClick={handleRun}
      disabled={running || !selected.length || !stock.length}
    >
      {running ? (
        <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
      ) : (
        <Play className="mr-2 h-3.5 w-3.5" strokeWidth={2.5} />
      )}
      {running
        ? "Solving…"
        : `Optimize ${selected.length} order${selected.length === 1 ? "" : "s"}`}
    </Button>
  );

  return (
    <div>
      <PageHeader
        eyebrow="Step 3 · Plan cuts"
        title="Plan the cuts"
        description="Every open order is selected. Set the blade width and what counts as a keepable offcut, then run the optimizer — it pools all the orders and uses your offcuts first."
        actions={
          <>
            <DemoWorkshopButton onLoaded={handleDemoLoaded} label="Sample workshop" />
            {renderRunButton()}
          </>
        }
      />

      {loading && !data ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading orders…
        </div>
      ) : error ? (
        <ErrorState
          title="Orders could not load"
          message={error}
          onRetry={reload}
        />
      ) : !orders.length ? (
        <EmptyState
          icon={Scissors}
          title="No open orders to plan yet"
          message="Add the cut lists your jobs need, or open the sample workshop to see the optimizer work on 30 realistic orders."
        >
          <Button
            size="sm"
            className="rounded-[2px] bg-ink text-paper hover:bg-ink/90"
            onClick={() => navigate({ to: "/orders" })}
          >
            Add orders
          </Button>
          <DemoWorkshopButton
            onLoaded={handleDemoLoaded}
            label="Try with sample workshop"
          />
        </EmptyState>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section className="overflow-hidden rounded-[2px] border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div className="flex items-baseline gap-2">
                <h2 className="text-sm font-semibold tracking-tight text-ink">Open orders</h2>
                <span className="num text-[11px] text-muted-foreground">
                  {selected.length}/{orders.length} selected · {pieceCount} cuts
                </span>
              </div>
              <button
                type="button"
                className="microlabel text-muted-foreground transition-colors hover:text-ink"
                onClick={() =>
                  setSelected(
                    selected.length === orders.length ? [] : orders.map((order) => order.id),
                  )
                }
              >
                {selected.length === orders.length ? "Clear" : "Select all"}
              </button>
            </div>

            <ul className="divide-y divide-border">
              {orders.map((order) => {
                const cuts = cutsByOrder[order.id] || [];
                const active = selected.includes(order.id);
                const totalMm = cuts.reduce(
                  (sum, cut) => sum + Number(cut.length || 0) * Number(cut.quantity || 0),
                  0,
                );
                const pieces = cuts.reduce((sum, cut) => sum + Number(cut.quantity || 0), 0);
                return (
                  <li key={order.id}>
                    <label
                      className={cn(
                        "flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors",
                        active ? "bg-signal-50/50" : "hover:bg-muted/40",
                      )}
                    >
                      <Checkbox checked={active} onCheckedChange={() => toggle(order.id)} />
                      <span
                        className="h-7 w-1 shrink-0 rounded-full"
                        style={{ backgroundColor: colorFor(order.id) }}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink">
                          {order.name}
                        </span>
                        <span className="num block truncate text-[10px] uppercase tracking-wider text-muted-foreground">
                          {order.reference || "no ref"} · {pieces} cuts · {cuts.length} sizes
                        </span>
                      </span>
                      <span className="num shrink-0 text-[11px] text-muted-foreground">
                        {mm(totalMm)} mm
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="space-y-4">
            <div className="rounded-[2px] border border-border bg-card p-4">
              <h2 className="microlabel mb-4 text-muted-foreground">Cutting rules</h2>
              <div className="space-y-4">
                <div>
                  <div className="flex items-center gap-1.5">
                    <Label htmlFor="kerf" className="text-xs font-medium text-ink">
                      Blade kerf
                    </Label>
                    <HelpTip text="The width of metal the blade removes with every cut." />
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <Input
                      id="kerf"
                      value={kerf}
                      onChange={(event) => setKerf(event.target.value)}
                      inputMode="numeric"
                      className="num h-9 rounded-[2px] text-sm"
                    />
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                      mm
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-1.5">
                    <Label htmlFor="min-offcut" className="text-xs font-medium text-ink">
                      Minimum offcut
                    </Label>
                    <HelpTip text="Shorter leftovers are scrapped, longer ones are kept in the offcut rack." />
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <Input
                      id="min-offcut"
                      value={minOffcut}
                      onChange={(event) => setMinOffcut(event.target.value)}
                      inputMode="numeric"
                      className="num h-9 rounded-[2px] text-sm"
                    />
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                      mm
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 border-t border-border pt-4">
                  <Checkbox
                    id="use-remnants"
                    checked={useRemnants}
                    onCheckedChange={(value) => setUseRemnants(Boolean(value))}
                    className="mt-0.5"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Label
                        htmlFor="use-remnants"
                        className="cursor-pointer text-xs font-medium text-ink"
                      >
                        Consume offcuts first
                      </Label>
                      <HelpTip text="Use the offcuts already in your rack before opening a new bar — an offcut costs nothing." />
                    </div>
                    <span className="num block text-[10px] text-muted-foreground">
                      {remnants.length} pieces · {mm(remnantMm)} mm available
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4">{renderRunButton(true)}</div>

              {hint && (
                <div className="mt-3 flex gap-2 rounded-[2px] border border-signal/40 bg-signal-50 p-2.5 text-[11px] leading-relaxed text-ink">
                  <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal" strokeWidth={2.5} />
                  <span>
                    Sample workshop loaded. Press <strong>Optimize</strong> — it plans all{" "}
                    {orders.length} orders together.
                  </span>
                </div>
              )}

              {!selected.length && (
                <p className="mt-2 text-center text-[11px] text-muted-foreground">
                  Select at least one order.
                </p>
              )}

              <p className="mt-3 border-t border-border pt-3 text-[11px] leading-relaxed text-muted-foreground">
                Offcuts go in first, then the shortest bar that fits. The same cuts always give the
                same plan.
              </p>
            </div>

            {!stock.length && (
              <div className="flex gap-2 rounded-[2px] border border-signal/30 bg-signal-50 p-3 text-[11px] leading-relaxed text-ink">
                <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal" strokeWidth={2} />
                <span>
                  No stock yet, so there is nothing to cut from.{" "}
                  <button
                    type="button"
                    className="underline decoration-signal/50 underline-offset-2"
                    onClick={() => navigate({ to: "/stock" })}
                  >
                    Add stock
                  </button>{" "}
                  first.
                </span>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}