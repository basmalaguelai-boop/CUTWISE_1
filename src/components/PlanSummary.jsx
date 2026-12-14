import { mm, money } from "@/lib/format";

/**
 * The plain sentence a first-time user needs after the optimizer runs.
 */
export default function PlanSummary({ plan }) {
  const orderCount = Number(plan.orders_count || 0);
  const barsUsed = Number(plan.bars_used || 0);
  const naiveBars = Number(plan.baseline_bars || 0);
  const savedBars = naiveBars - barsUsed;
  const savedPct = naiveBars > 0 ? Math.round((savedBars / naiveBars) * 100) : 0;

  const sentence =
    savedBars > 0
      ? `Planned ${orderCount} orders on ${barsUsed} bars. Cutting them one by one would have needed ${naiveBars}. You save ${savedBars} ${
          savedBars === 1 ? "bar" : "bars"
        } (${savedPct} per cent).`
      : `Planned ${orderCount} orders on ${barsUsed} bars. The one-by-one plan needs ${naiveBars} bars too, so this batch saves nothing.`;

  return (
    <div className="mb-5 rounded-[2px] border border-ink bg-ink px-5 py-5 text-paper">
      <div className="num text-[10px] uppercase tracking-[0.16em] text-paper/45">
        {plan.orders_count} orders · {plan.cuts_count} cuts · {barsUsed} bars
      </div>
      <p className="mt-2 max-w-3xl text-[17px] font-medium leading-snug text-paper sm:text-[19px]">
        {sentence}
      </p>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1.5 border-t border-paper/10 pt-3">
        <span className="num text-[10px] uppercase tracking-wider text-paper/45">
          material <span className="text-paper">{money(plan.cost)} AED</span>
        </span>
        <span className="num text-[10px] uppercase tracking-wider text-paper/45">
          one by one <span className="text-paper">{money(plan.baseline_cost)} AED</span>
        </span>
        <span className="num text-[10px] uppercase tracking-wider text-paper/45">
          yield <span className="text-paper">{Number(plan.yield_pct || 0).toFixed(1)}%</span>
        </span>
        <span className="num text-[10px] uppercase tracking-wider text-paper/45">
          offcut <span className="text-paper">{mm(plan.offcut_mm)} mm</span>
        </span>
      </div>
    </div>
  );
}