import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Play, Recycle, Scissors, TriangleAlert } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { colorFor } from "@/components/BarDiagram";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { base44 } from "@/api/base44Client";
import { loadDemoData, runOptimization } from "@/lib/server-fns";
import { mm } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/")({
  component: PlannerPage,
  head: () => ({ meta: [{ title: "Planner · CUTWISE" }] }),
});

function PlannerPage() {
  const navigate = useNavigate();
  const runFn = useServerFn(runOptimization);
  const demoFn = useServerFn(loadDemoData);

  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [cutsByOrder, setCutsByOrder] = useState({});
  const [stock, setStock] = useState([]);
  const [remnants, setRemnants] = useState([]);
  const [selected, setSelected] = useState([]);
  const [kerf, setKerf] = useState("3");
  const [minOffcut, setMinOffcut] = useState("300");
  const [useRemnants, setUseRemnants] = useState(true);
  const [running, setRunning] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const seededRef = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [orderPage, stockList, remnantList, planPage] = await Promise.all([
      base44.entities.Order.filter({ status: "open" }, { sort: "-created_date", limit: 300 }),
      base44.entities.Stock.list(),
      base44.entities.Remnant.filter({ status: "available" }),
      base44.entities.Plan.list({ limit: 1 }),
    ]);
    const openOrders = orderPage.items || [];

    // A brand-new workspace opens with the sample workshop already in it.
    const brandNew =
      !openOrders.length &&
      !(stockList || []).length &&
      !(remnantList || []).length &&
      !(planPage?.items || []).length;
    if (brandNew && !seededRef.current) {
      seededRef.current = true;
      try {
        await demoFn();
        return load();
      } catch (error) {
        setLoading(false);
        return;
      }
    }
    const ids = openOrders.map((order) => order.id);
    const cuts = ids.length
      ? (await base44.entities.Cut.filter({ order_id: { $in: ids } }, { limit: 2000 })).items || []
      : [];

    const grouped = {};
    for (const cut of cuts) {
      if (!grouped[cut.order_id]) grouped[cut.order_id] = [];
      grouped[cut.order_id].push(cut);
    }

    setOrders(openOrders);
    setCutsByOrder(grouped);
    setStock(stockList || []);
    setRemnants(remnantList || []);
    setSelected((prev) => {
      const kept = prev.filter((id) => ids.includes(id));
      return kept.length ? kept : ids;
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const materialCount = useMemo(() => new Set(stock.map((item) => item.material)).size, [stock]);
  const remnantMm = useMemo(
    () => remnants.reduce((sum, item) => sum + Number(item.length || 0), 0),
    [remnants],
  );

  const selectedOrders = orders.filter((order) => selected.includes(order.id));
  const pieceCount = selectedOrders.reduce(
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
    } catch (error) {
      toast.error(error?.message || "The optimizer could not run");
      setRunning(false);
    }
  }

  async function handleDemo() {
    setDemoBusy(true);
    try {
      const result = await demoFn();
      toast.success(`Loaded ${result.orders} demo orders · ${result.cuts} cuts`);
      setSelected([]);
      await load();
    } catch (error) {
      toast.error(error?.message || "Could not load the demo workshop");
    } finally {
      setDemoBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Planner"
        title="Build a cutting plan"
        description="Pick the orders to cut, set the blade and offcut rules, then let the solver pack every piece — remnants first — with as little waste as it can find."
        actions={
          <>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-[2px] border-border bg-card"
                  disabled={demoBusy}
                >
                  {demoBusy ? (
                    <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Recycle className="mr-2 h-3.5 w-3.5" strokeWidth={2} />
                  )}
                  Load demo data
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-[2px]">
                <AlertDialogHeader>
                  <AlertDialogTitle>Load the demo workshop?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This replaces your stock, orders, remnants and plans with a student robotics
                    team's rack: 5 stock types, 5 remnants and 30 realistic orders.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="rounded-[2px]">Cancel</AlertDialogCancel>
                  <AlertDialogAction className="rounded-[2px]" onClick={handleDemo}>
                    Load demo
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <Button
              size="sm"
              className="rounded-[2px] bg-ink text-paper hover:bg-ink/90"
              onClick={handleRun}
              disabled={running || !selected.length}
            >
              {running ? (
                <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="mr-2 h-3.5 w-3.5" strokeWidth={2} />
              )}
              {running ? "Solving…" : "Run optimizer"}
            </Button>
          </>
        }
      />

      {!loading && !orders.length ? (
        <div className="rounded-[2px] border border-dashed border-border bg-card px-6 py-14 text-center">
          <Scissors className="mx-auto h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
          <h2 className="mt-3 text-base font-semibold text-ink">No open orders to cut</h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">
            Add an order with its cut list, or load the demo workshop to see the optimizer work on
            30 realistic jobs.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="rounded-[2px]"
              onClick={() => navigate({ to: "/orders" })}
            >
              Go to orders
            </Button>
            <Button
              size="sm"
              className="rounded-[2px] bg-ink text-paper hover:bg-ink/90"
              onClick={handleDemo}
              disabled={demoBusy}
            >
              {demoBusy && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />}
              Load demo data
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section className="overflow-hidden rounded-[2px] border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div className="flex items-baseline gap-2">
                <h2 className="text-sm font-semibold tracking-tight text-ink">Pending orders</h2>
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

            {loading ? (
              <div className="flex items-center gap-2 px-4 py-8 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading orders…
              </div>
            ) : (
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
            )}
          </section>

          <section className="space-y-4">
            <div className="rounded-[2px] border border-border bg-card p-4">
              <h2 className="microlabel mb-4 text-muted-foreground">Cutting rules</h2>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="kerf" className="text-xs font-medium text-ink">
                    Blade kerf
                  </Label>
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
                  <Label htmlFor="min-offcut" className="text-xs font-medium text-ink">
                    Keep offcuts from
                  </Label>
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

                <label className="flex cursor-pointer items-start gap-2.5 border-t border-border pt-4">
                  <Checkbox
                    checked={useRemnants}
                    onCheckedChange={(value) => setUseRemnants(Boolean(value))}
                    className="mt-0.5"
                  />
                  <span className="min-w-0">
                    <span className="block text-xs font-medium text-ink">
                      Consume remnants first
                    </span>
                    <span className="num block text-[10px] text-muted-foreground">
                      {remnants.length} pieces · {mm(remnantMm)} mm available
                    </span>
                  </span>
                </label>
              </div>

              <Button
                className="mt-4 w-full rounded-[2px] bg-signal text-white hover:bg-signal/90"
                onClick={handleRun}
                disabled={running || !selected.length}
              >
                {running ? (
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="mr-2 h-3.5 w-3.5" strokeWidth={2.5} />
                )}
                {running ? "Solving…" : `Optimize ${selected.length} orders`}
              </Button>
              {!selected.length && (
                <p className="mt-2 text-center text-[11px] text-muted-foreground">
                  Select at least one order.
                </p>
              )}
            </div>

            <div className="rounded-[2px] border border-border bg-card p-4">
              <div className="microlabel mb-2 flex items-center gap-1.5 text-muted-foreground">
                <Scissors className="h-3 w-3" strokeWidth={2} /> How it solves
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                First-fit-decreasing baseline, then best-fit-decreasing with a bounded local search
                that tries to empty whole bars. Remnants are packed before any new bar is opened.
                Same input, same plan.
              </p>
              <div className="num mt-3 flex justify-between border-t border-border pt-3 text-[10px] uppercase tracking-wider text-muted-foreground">
                <span>{materialCount} materials</span>
                <span>{stock.length} stock types</span>
              </div>
            </div>

            {!stock.length && !loading && (
              <div className="flex gap-2 rounded-[2px] border border-signal/30 bg-signal-50 p-3 text-[11px] leading-relaxed text-ink">
                <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal" strokeWidth={2} />
                <span>
                  No stock defined yet.{" "}
                  <button
                    type="button"
                    className="underline decoration-signal/50 underline-offset-2"
                    onClick={() => navigate({ to: "/stock" })}
                  >
                    Add stock
                  </button>{" "}
                  so the solver knows what bars it can cut from.
                </span>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}