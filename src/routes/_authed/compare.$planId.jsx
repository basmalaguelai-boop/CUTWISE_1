import { useCallback } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Loader2 } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import CompareBars from "@/components/CompareBars";
import ErrorState from "@/components/ErrorState";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { getPlanLayout } from "@/lib/server-fns";
import { mm, money, pct, signed } from "@/lib/format";
import { cn } from "@/lib/utils";
import useSafeLoad from "@/hooks/useSafeLoad";

export const Route = createFileRoute("/_authed/compare/$planId")({
  component: ComparePage,
  head: () => ({ meta: [{ title: "Compare plans · CUTWISE" }] }),
});

function ComparePage() {
  const { planId } = Route.useParams();
  const layoutFn = useServerFn(getPlanLayout);

  const loader = useCallback(async () => {
    const plan = await base44.entities.Plan.get(planId);
    const layout = await layoutFn({ data: { plan_id: planId } });
    return { plan, layout };
  }, [planId, layoutFn]);

  const { data, loading, error, reload } = useSafeLoad(loader, [planId]);

  if (loading && !data) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading comparison…
      </div>
    );
  }

  if (error) {
    return <ErrorState title="The comparison could not load" message={error} onRetry={reload} />;
  }

  const plan = data?.plan;
  const naive = data?.layout?.baseline?.stats;
  const opt = data?.layout?.optimized?.stats;

  if (!plan || !naive || !opt) {
    return (
      <div className="rounded-[2px] border border-dashed border-border bg-card px-6 py-14 text-center">
        <h2 className="text-base font-semibold text-ink">Comparison unavailable</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          This plan has no stored one-by-one baseline. Run the optimizer again from Plan cuts.
        </p>
        <Button asChild variant="outline" size="sm" className="mt-5 rounded-[2px]">
          <Link to="/plans">Back to history</Link>
        </Button>
      </div>
    );
  }

  const rows = [
    { label: "Bars used", naive: naive.bars, opt: opt.bars, better: "lower", format: mm },
    {
      label: "New bars bought",
      naive: naive.stock_bars,
      opt: opt.stock_bars,
      better: "lower",
      format: mm,
    },
    {
      label: "Offcuts used",
      naive: naive.remnant_bars,
      opt: opt.remnant_bars,
      better: "higher",
      format: mm,
    },
    {
      label: "Length bought",
      naive: naive.purchased_mm,
      opt: opt.purchased_mm,
      better: "lower",
      format: mm,
      unit: "mm",
    },
    {
      label: "Offcut",
      naive: naive.offcut_mm,
      opt: opt.offcut_mm,
      better: "lower",
      format: mm,
      unit: "mm",
    },
    {
      label: "Keepable offcuts",
      naive: naive.keepable_offcuts,
      opt: opt.keepable_offcuts,
      better: "higher",
      format: mm,
    },
    {
      label: "Material yield",
      naive: naive.yield_pct,
      opt: opt.yield_pct,
      better: "higher",
      format: pct,
      unit: "%",
    },
    {
      label: "Material cost",
      naive: naive.cost,
      opt: opt.cost,
      better: "lower",
      format: money,
      unit: "AED",
    },
  ];

  const materialRows = (() => {
    const byMaterial = new Map();
    for (const group of data.layout.baseline?.groups || []) {
      byMaterial.set(group.material, { naive: (group.bars || []).length, opt: 0 });
    }
    for (const group of data.layout.optimized?.groups || []) {
      const entry = byMaterial.get(group.material) || { naive: 0, opt: 0 };
      entry.opt = (group.bars || []).length;
      byMaterial.set(group.material, entry);
    }
    return [...byMaterial.entries()]
      .map(([material, counts]) => ({ material, ...counts }))
      .sort((a, b) => a.material.localeCompare(b.material));
  })();

  const barsSaved = naive.bars - opt.bars;
  const mmSaved = naive.purchased_mm - opt.purchased_mm;
  const moneySaved = naive.cost - opt.cost;

  return (
    <div>
      <PageHeader
        eyebrow="Compare"
        title="One by one vs optimized"
        description={`${plan.name} · kerf ${plan.kerf} mm. The one-by-one plan cuts each order on its own bars and never mixes orders. The optimized plan pools every order and uses offcuts first.`}
        actions={
          <Button asChild variant="outline" size="sm" className="rounded-[2px] bg-card">
            <Link to="/plans/$planId" params={{ planId: plan.id }}>
              <ArrowLeft className="mr-2 h-3.5 w-3.5" strokeWidth={2} />
              Back to plan
            </Link>
          </Button>
        }
      />

      <div className="mb-5 rounded-[2px] border border-ink bg-ink px-5 py-5 text-paper">
        <div className="microlabel text-paper/45">What the optimizer saved</div>
        <p className="mt-2 text-[20px] font-semibold leading-snug sm:text-[24px]">
          {barsSaved > 0
            ? `You save ${barsSaved} ${barsSaved === 1 ? "bar" : "bars"}, ${mm(mmSaved)} mm, ${money(
                moneySaved,
              )} AED`
            : `No difference on this batch — ${opt.bars} bars either way`}
        </p>
        <div className="num mt-2 text-[11px] text-paper/50">
          {naive.bars} bars one by one → {opt.bars} bars optimized ·{" "}
          {naive.purchased_mm === opt.purchased_mm
            ? `${mm(opt.purchased_mm)} mm bought either way`
            : `${mm(naive.purchased_mm)} mm → ${mm(opt.purchased_mm)} mm bought`}
        </div>
      </div>

      <div className="overflow-hidden rounded-[2px] border border-border bg-card">
        <div className="grid grid-cols-[minmax(0,1fr)_80px_80px_84px] gap-2 border-b border-border px-4 py-2 sm:grid-cols-[minmax(0,1fr)_120px_120px_120px] sm:gap-3">
          <span className="microlabel text-muted-foreground">Metric</span>
          <span className="microlabel text-right text-muted-foreground">One by one</span>
          <span className="microlabel text-right text-muted-foreground">Optimized</span>
          <span className="microlabel text-right text-muted-foreground">Δ</span>
        </div>

        {rows.map((row) => {
          const diff = row.better === "lower" ? row.naive - row.opt : row.opt - row.naive;
          const good = diff > 0.0001;
          const bad = diff < -0.0001;
          return (
            <div
              key={row.label}
              className="grid grid-cols-[minmax(0,1fr)_80px_80px_84px] items-baseline gap-2 border-b border-border px-4 py-2.5 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_120px_120px_120px] sm:gap-3"
            >
              <span className="truncate text-[12px] text-ink">{row.label}</span>
              <span className="num text-right text-[12px] text-muted-foreground">
                {row.format(row.naive)}
                {row.unit ? ` ${row.unit}` : ""}
              </span>
              <span className="num text-right text-[12px] font-medium text-ink">
                {row.format(row.opt)}
                {row.unit ? ` ${row.unit}` : ""}
              </span>
              <span
                className={cn(
                  "num text-right text-[12px]",
                  good && "font-medium text-emerald-700",
                  bad && "text-destructive",
                  !good && !bad && "text-muted-foreground",
                )}
              >
                {Math.abs(diff) < 0.0001
                  ? "—"
                  : `${signed(diff, row.unit === "%" ? 1 : 0)}${row.unit ? ` ${row.unit}` : ""}`}
              </span>
            </div>
          );
        })}
      </div>

      <section className="mt-5 overflow-hidden rounded-[2px] border border-border bg-card">
        <div className="border-b border-border px-4 py-2.5">
          <span className="microlabel text-muted-foreground">Bars per material</span>
        </div>
        <CompareBars rows={materialRows} />
      </section>

      <p className="mt-4 max-w-3xl text-[11px] leading-relaxed text-muted-foreground">
        Positive deltas are savings: fewer bars, less length bought, less offcut, less money. The
        solver optimises for material cost first, then bar count, then offcut, inside a two second
        budget. It is deterministic — the same cuts and stock always produce the same plan.
      </p>
    </div>
  );
}