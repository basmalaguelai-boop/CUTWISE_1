import { useCallback } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, LayoutList, Loader2 } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { dateTime, mm, money } from "@/lib/format";
import { cn } from "@/lib/utils";
import useSafeLoad from "@/hooks/useSafeLoad";

export const Route = createFileRoute("/_authed/plans/")({
  component: HistoryPage,
  head: () => ({ meta: [{ title: "History · CUTWISE" }] }),
});

function HistoryPage() {
  const loader = useCallback(async () => {
    const page = await base44.entities.Plan.list({ sort: "-created_date", limit: 60 });
    return page?.items || [];
  }, []);

  const { data, loading, error, reload } = useSafeLoad(loader);
  const plans = data || [];

  return (
    <div>
      <PageHeader
        eyebrow="Step 5 · History"
        title="Cutting history"
        description="Every optimization run is kept with both its one-by-one and optimized result, so you can see what the solver actually saved."
      />

      {loading && !data ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading plans…
        </div>
      ) : error ? (
        <ErrorState title="History could not load" message={error} onRetry={reload} />
      ) : !plans.length ? (
        <EmptyState
          icon={LayoutList}
          title="No plans yet"
          message="Run the optimizer and the cutting plan lands here, with its savings against cutting each order on its own."
        >
          <Button asChild size="sm" className="rounded-[2px] bg-ink text-paper hover:bg-ink/90">
            <Link to="/planner">Plan some cuts</Link>
          </Button>
        </EmptyState>
      ) : (
        <div className="overflow-hidden rounded-[2px] border border-border bg-card">
          <div className="hidden grid-cols-[minmax(0,1fr)_110px_110px_120px_120px_100px_28px] gap-3 border-b border-border px-4 py-2 md:grid">
            <span className="microlabel text-muted-foreground">Plan</span>
            <span className="microlabel text-right text-muted-foreground">Bars</span>
            <span className="microlabel text-right text-muted-foreground">Saved</span>
            <span className="microlabel text-right text-muted-foreground">Yield</span>
            <span className="microlabel text-right text-muted-foreground">Cost</span>
            <span className="microlabel text-center text-muted-foreground">Status</span>
            <span />
          </div>
          {plans.map((plan) => {
            const barsSaved = Number(plan.saved_bars ?? 0);
            const costSaved = Number(plan.saved_cost ?? 0);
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
                  {barsSaved > 0 ? `${mm(barsSaved)} fewer` : "—"}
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