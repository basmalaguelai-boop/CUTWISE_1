import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeftRight, CheckCircle2, Loader2, TriangleAlert } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import StatTile from "@/components/StatTile";
import PlanGroups from "@/components/PlanGroups";
import ConfirmPlanDialog from "@/components/ConfirmPlanDialog";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { dateTime, mm, money } from "@/lib/format";

export const Route = createFileRoute("/_authed/plans/$planId")({
  component: PlanDetailPage,
  head: () => ({ meta: [{ title: "Cutting plan · CUTWISE" }] }),
});

function PlanDetailPage() {
  const { planId } = Route.useParams();
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);

  const load = useCallback(async () => {
    try {
      setPlan(await base44.entities.Plan.get(planId));
    } catch (error) {
      setMissing(true);
    } finally {
      setLoading(false);
    }
  }, [planId]);

  useEffect(() => {
    load();
  }, [load]);

  const payload = useMemo(() => {
    if (!plan?.plan_data) return null;
    try {
      return JSON.parse(plan.plan_data);
    } catch (error) {
      return null;
    }
  }, [plan]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading plan…
      </div>
    );
  }

  if (missing || !plan) {
    return (
      <div className="rounded-[2px] border border-dashed border-border bg-card px-6 py-14 text-center">
        <h2 className="text-base font-semibold text-ink">Plan not found</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          It may have been deleted. Run the optimizer again from the planner.
        </p>
        <Button asChild variant="outline" size="sm" className="mt-5 rounded-[2px]">
          <Link to="/plans">Back to plans</Link>
        </Button>
      </div>
    );
  }

  const stats = payload?.stats || {};
  const groups = payload?.groups || [];
  const unplaced = payload?.unplaced || [];
  const barsSaved = Number(plan.baseline_bars || 0) - Number(plan.bars_used || 0);
  const costSaved = Number(plan.baseline_cost || 0) - Number(plan.cost || 0);
  const keepableBars = groups
    .flatMap((group) => group.bars || [])
    .filter((bar) => bar.keepable);

  return (
    <div>
      <PageHeader
        eyebrow={plan.status === "committed" ? "Committed plan" : "Draft plan"}
        title={plan.name}
        description={`${dateTime(plan.created_date)} · kerf ${plan.kerf} mm · keep offcuts from ${plan.min_offcut} mm${
          plan.use_remnants ? " · remnants consumed first" : " · new stock only"
        }`}
        actions={
          <>
            <Button asChild variant="outline" size="sm" className="rounded-[2px] bg-card">
              <Link to="/compare/$planId" params={{ planId: plan.id }}>
                <ArrowLeftRight className="mr-2 h-3.5 w-3.5" strokeWidth={2} />
                Compare with naive
              </Link>
            </Button>
            {plan.status === "committed" ? (
              <span className="flex items-center gap-1.5 rounded-[2px] border border-emerald-600/30 bg-emerald-50 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" /> committed
              </span>
            ) : (
              <ConfirmPlanDialog plan={plan} onCommitted={load} />
            )}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile
          label="Bars used"
          value={mm(plan.bars_used)}
          unit="bars"
          hint={`${mm(stats.stock_bars)} new · ${mm(stats.remnant_bars)} remnant`}
          emphasis
        />
        <StatTile
          label="Material yield"
          value={Number(plan.yield_pct || 0).toFixed(1)}
          unit="%"
          hint="cut mm ÷ bar mm"
        />
        <StatTile
          label="Total offcut"
          value={mm(plan.offcut_mm)}
          unit="mm"
          hint={`${mm(plan.piece_count)} pieces`}
        />
        <StatTile
          label="Keepable"
          value={mm(plan.keepable_offcuts)}
          unit="offcuts"
          hint={`≥ ${plan.min_offcut} mm`}
        />
        <StatTile
          label="Solver"
          value={mm(plan.solver_ms)}
          unit="ms"
          hint={`${mm(payload?.nodes)} search nodes`}
        />
        <StatTile
          label="Saved vs naive"
          value={barsSaved === 0 ? "0" : mm(barsSaved)}
          unit={barsSaved === 1 ? "bar" : "bars"}
          hint={`${money(costSaved)} on material`}
        />
      </div>

      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 rounded-[2px] border border-border bg-card px-4 py-2.5">
        <span className="num text-[10px] uppercase tracking-wider text-muted-foreground">
          bought <span className="text-ink">{mm(plan.purchased_mm)} mm</span>
        </span>
        <span className="num text-[10px] uppercase tracking-wider text-muted-foreground">
          cut <span className="text-ink">{mm(stats.cut_mm)} mm</span>
        </span>
        <span className="num text-[10px] uppercase tracking-wider text-muted-foreground">
          cost <span className="text-ink">{money(plan.cost)}</span>
        </span>
        <span className="num text-[10px] uppercase tracking-wider text-muted-foreground">
          naive <span className="text-ink">{mm(plan.baseline_bars)} bars</span>
        </span>
      </div>

      {unplaced.length > 0 && (
        <div className="mt-4 flex gap-2 rounded-[2px] border border-destructive/30 bg-destructive/5 p-3 text-[11px] leading-relaxed text-ink">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-destructive" strokeWidth={2} />
          <span>
            {unplaced.length} cuts are longer than any stock bar you have and were left out:{" "}
            {unplaced
              .slice(0, 6)
              .map((piece) => `${piece.length} mm`)
              .join(", ")}
            {unplaced.length > 6 ? "…" : ""}. Add a longer stock length and run again.
          </span>
        </div>
      )}

      <section className="mt-5 overflow-hidden rounded-[2px] border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
          <span className="microlabel text-muted-foreground">Cutting plan · drawn to scale</span>
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
              <span className="h-2.5 w-2.5 bg-[#1F4E79]" /> cut
              <span className="ml-2 h-2.5 w-2.5 bg-ink" /> kerf
              <span className="ml-2 hatch h-2.5 w-2.5 bg-muted ring-1 ring-inset ring-ink/15" />{" "}
              offcut
            </span>
          </div>
        </div>
        <PlanGroups groups={groups} kerf={Number(plan.kerf || 3)} />
      </section>

      <section className="mt-5 overflow-hidden rounded-[2px] border border-border bg-card">
        <div className="flex items-baseline justify-between border-b border-border px-4 py-2.5">
          <span className="microlabel text-muted-foreground">Offcuts worth keeping</span>
          <span className="num text-[10px] uppercase tracking-wider text-muted-foreground">
            {keepableBars.length} pieces ·{" "}
            {mm(keepableBars.reduce((sum, bar) => sum + Number(bar.offcut_mm || 0), 0))} mm
          </span>
        </div>
        {keepableBars.length ? (
          <div className="divide-y divide-border">
            {keepableBars.map((bar) => (
              <div key={bar.code} className="flex items-center gap-3 px-4 py-2.5">
                <span className="num w-10 text-[11px] font-semibold text-ink">{bar.code}</span>
                <span className="min-w-0 flex-1 truncate text-[12px] text-ink">{bar.material}</span>
                <span className="num text-[12px] font-medium text-ink">{mm(bar.offcut_mm)} mm</span>
                <span className="num w-24 text-right text-[10px] uppercase tracking-wider text-muted-foreground">
                  {bar.source === "remnant" ? "from remnant" : "from new bar"}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="px-4 py-6 text-sm text-muted-foreground">
            No offcut reaches {plan.min_offcut} mm on this plan, so nothing goes back into the rack.
          </p>
        )}
      </section>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[2px] border border-border bg-card px-4 py-3">
        <p className="max-w-xl text-[11px] leading-relaxed text-muted-foreground">
          {plan.status === "committed"
            ? "Committed: stock was reduced, remnants consumed and new offcuts logged."
            : "This is a draft. Confirming it updates stock and the remnant inventory."}
        </p>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm" className="rounded-[2px]">
            <Link to="/plans">All plans</Link>
          </Button>
          {plan.status !== "committed" && (
            <ConfirmPlanDialog plan={plan} onCommitted={load} />
          )}
        </div>
      </div>
    </div>
  );
}