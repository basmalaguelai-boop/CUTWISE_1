import { useCallback } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeftRight, CheckCircle2, Loader2, TriangleAlert } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import StatTile from "@/components/StatTile";
import PlanGroups from "@/components/PlanGroups";
import PlanSummary from "@/components/PlanSummary";
import ConfirmPlanDialog from "@/components/ConfirmPlanDialog";
import ErrorState from "@/components/ErrorState";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { getPlanLayout } from "@/lib/server-fns";
import { dateTime, mm, money } from "@/lib/format";
import useSafeLoad from "@/hooks/useSafeLoad";

export const Route = createFileRoute("/_authed/plans/$planId")({
  component: PlanDetailPage,
  head: () => ({ meta: [{ title: "Cutting plan · CUTWISE" }] }),
});

function PlanDetailPage() {
  const { planId } = Route.useParams();
  const layoutFn = useServerFn(getPlanLayout);

  // The record is light; the bars and cuts are fetched only when a plan is opened.
  const loader = useCallback(async () => {
    let plan = null;
    try {
      plan = await base44.entities.Plan.get(planId);
    } catch (err) {
      const status = err?.status || err?.response?.status;
      if (status === 404) return { plan: null, layout: null, layoutError: null };
      throw err;
    }
    if (!plan) return { plan: null, layout: null, layoutError: null };

    let layout = null;
    let layoutError = null;
    if (plan.plan_file_url) {
      try {
        layout = await layoutFn({ data: { plan_id: planId } });
      } catch (err) {
        layoutError = err?.message || "The stored layout could not be read.";
      }
    } else {
      layoutError = "This plan has no stored layout. Run the optimizer again to rebuild it.";
    }
    return { plan, layout, layoutError };
  }, [planId, layoutFn]);

  const { data, loading, error, reload } = useSafeLoad(loader, [planId]);

  if (loading && !data) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading plan…
      </div>
    );
  }

  if (error) {
    return <ErrorState title="This plan could not load" message={error} onRetry={reload} />;
  }

  if (!data?.plan) {
    return (
      <div className="rounded-[2px] border border-dashed border-border bg-card px-6 py-14 text-center">
        <h2 className="text-base font-semibold text-ink">Plan not found</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          It may have been deleted. Run the optimizer again from Plan cuts.
        </p>
        <Button asChild variant="outline" size="sm" className="mt-5 rounded-[2px]">
          <Link to="/plans">Back to history</Link>
        </Button>
      </div>
    );
  }

  const plan = data.plan;
  const layout = data.layout;
  const groups = layout?.optimized?.groups || [];
  const unplaced = layout?.optimized?.unplaced || [];
  const stats = layout?.optimized?.stats || {};
  const keepableBars = groups
    .flatMap((group) => group.bars || [])
    .filter((bar) => bar.keepable);

  return (
    <div>
      <PageHeader
        eyebrow={plan.status === "committed" ? "Committed plan" : "Step 4 · Confirm"}
        title={plan.name}
        description={`${dateTime(plan.created_date)} · kerf ${plan.kerf} mm · keep offcuts from ${plan.min_offcut} mm${
          plan.use_remnants ? " · offcuts consumed first" : " · new stock only"
        }`}
        actions={
          <>
            <Button asChild variant="outline" size="sm" className="rounded-[2px] bg-card">
              <Link to="/compare/$planId" params={{ planId: plan.id }}>
                <ArrowLeftRight className="mr-2 h-3.5 w-3.5" strokeWidth={2} />
                Compare with one-by-one
              </Link>
            </Button>
            {plan.status === "committed" ? (
              <span className="flex items-center gap-1.5 rounded-[2px] border border-emerald-600/30 bg-emerald-50 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" /> committed
              </span>
            ) : (
              <ConfirmPlanDialog plan={plan} onCommitted={reload} />
            )}
          </>
        }
      />

      <PlanSummary plan={plan} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile
          label="Bars used"
          value={mm(plan.bars_used)}
          unit="bars"
          hint={`${mm(plan.new_bars)} new · ${mm(plan.remnant_bars)} offcut`}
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
          hint={`${mm(plan.pieces_count)} pieces`}
        />
        <StatTile
          label="Keepable"
          value={mm(plan.keepable_offcuts)}
          unit="offcuts"
          hint={`≥ ${plan.min_offcut} mm`}
        />
        <StatTile label="Material cost" value={money(plan.cost)} unit="AED" />
        <StatTile
          label="Saved vs one-by-one"
          value={mm(plan.saved_bars)}
          unit={Number(plan.saved_bars) === 1 ? "bar" : "bars"}
          hint={`${money(plan.saved_cost)} on material`}
        />
      </div>

      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 rounded-[2px] border border-border bg-card px-4 py-2.5">
        <span className="num text-[10px] uppercase tracking-wider text-muted-foreground">
          bought <span className="text-ink">{mm(plan.purchased_mm)} mm</span>
        </span>
        {layout && (
          <span className="num text-[10px] uppercase tracking-wider text-muted-foreground">
            cut <span className="text-ink">{mm(stats.cut_mm)} mm</span>
          </span>
        )}
        <span className="num text-[10px] uppercase tracking-wider text-muted-foreground">
          one by one <span className="text-ink">{mm(plan.baseline_bars)} bars</span>
        </span>
        <span className="num text-[10px] uppercase tracking-wider text-muted-foreground">
          solver <span className="text-ink">{mm(plan.solver_ms)} ms</span>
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

      {data.layoutError ? (
        <div className="mt-5">
          <ErrorState
            title="The cutting layout could not be read"
            message={data.layoutError}
            onRetry={reload}
          />
        </div>
      ) : (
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
      )}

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
                  {bar.source === "remnant" ? "from offcut" : "from new bar"}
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
            ? "Committed: stock was reduced, offcuts consumed and new offcuts logged in the rack."
            : "This is a draft. Confirming it takes the bars out of stock and logs the new offcuts."}
        </p>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm" className="rounded-[2px]">
            <Link to="/plans">History</Link>
          </Button>
          {plan.status !== "committed" && <ConfirmPlanDialog plan={plan} onCommitted={reload} />}
        </div>
      </div>
    </div>
  );
}