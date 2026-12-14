import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Loader2 } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { base44 } from "@/api/base44Client";
import { dateTime, mm, money } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/plans/")({
  component: PlansPage,
  head: () => ({ meta: [{ title: "Plans · CUTWISE" }] }),
});

function PlansPage() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    base44.entities.Plan.list({ sort: "-created_date", limit: 60 })
      .then((page) => setPlans(page?.items || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader
        eyebrow="Plans"
        title="Cutting history"
        description="Every optimization run is kept with both its naive and optimized result, so you can see what the solver actually saved."
      />

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading plans…
        </div>
      ) : !plans.length ? (
        <div className="rounded-[2px] border border-dashed border-border bg-card px-6 py-14 text-center">
          <h2 className="text-base font-semibold text-ink">No plans yet</h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">
            Run the optimizer from the planner and the cutting plan lands here.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-[2px] border border-border bg-card">
          <div className="hidden grid-cols-[minmax(0,1fr)_110px_110px_120px_120px_100px_28px] gap-3 border-b border-border px-4 py-2 md:grid">
            <span className="microlabel text-muted-foreground">Plan</span>
            <span className="microlabel text-right text-muted-foreground">Bars</span>
            <span className="microlabel text-right text-muted-foreground">vs naive</span>
            <span className="microlabel text-right text-muted-foreground">Yield</span>
            <span className="microlabel text-right text-muted-foreground">Cost</span>
            <span className="microlabel text-center text-muted-foreground">Status</span>
            <span />
          </div>
          {plans.map((plan) => {
            const barsSaved = Number(plan.baseline_bars || 0) - Number(plan.bars_used || 0);
            const costSaved = Number(plan.baseline_cost || 0) - Number(plan.cost || 0);
            return (
              <Link
                key={plan.id}
                to="/plans/$planId"
                params={{ planId: plan.id }}
                className="grid grid-cols-2 items-center gap-3 border-b border-border px-4 py-3 transition-colors last:border-b-0 hover:bg-muted/40 md:grid-cols-[minmax(0,1fr)_110px_110px_120px_120px_100px_28px]"
              >
                <div className="col-span-2 min-w-0 md:col-span-1">
                  <div className="truncate text-sm font-medium text-ink">{plan.name}</div>
                  <div className="num text-[10px] uppercase tracking-wider text-muted-foreground">
                    {dateTime(plan.created_date)} · kerf {plan.kerf} mm
                  </div>
                </div>
                <div className="num hidden text-right text-[12px] text-ink md:block">
                  {mm(plan.bars_used)}
                </div>
                <div
                  className={cn(
                    "num hidden text-right text-[12px] md:block",
                    barsSaved > 0 ? "text-emerald-700" : "text-muted-foreground",
                  )}
                >
                  {barsSaved === 0 ? "—" : `${mm(barsSaved)} fewer`}
                </div>
                <div className="num hidden text-right text-[12px] text-muted-foreground md:block">
                  {Number(plan.yield_pct || 0).toFixed(1)}%
                </div>
                <div className="num hidden text-right text-[12px] text-ink md:block">
                  {money(plan.cost)}
                </div>
                <div className="flex justify-start md:justify-center">
                  <span
                    className={cn(
                      "rounded-[2px] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.12em]",
                      plan.status === "committed"
                        ? "bg-ink text-paper"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {plan.status}
                  </span>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <span className="num text-[10px] text-muted-foreground md:hidden">
                    {money(costSaved)} saved
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}