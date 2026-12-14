import BarDiagram from "@/components/BarDiagram";
import { mm } from "@/lib/format";

export default function PlanGroups({ groups = [], kerf = 3, emptyLabel = "No bars in this plan." }) {
  if (!groups.length) {
    return <p className="px-4 py-8 text-sm text-muted-foreground">{emptyLabel}</p>;
  }

  return (
    <div className="space-y-8 p-4">
      {groups.map((group) => {
        const bars = group.bars || [];
        const offcut = bars.reduce((sum, bar) => sum + Number(bar.offcut_mm || 0), 0);
        const keepable = bars.filter((bar) => bar.keepable).length;
        return (
          <div key={group.material}>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-2">
              <h3 className="text-sm font-semibold tracking-tight text-ink">{group.material}</h3>
              <div className="num flex gap-3 text-[10px] uppercase tracking-wider text-muted-foreground">
                <span>{bars.length} bars</span>
                <span>offcut {mm(offcut)} mm</span>
                <span>{keepable} keepable</span>
              </div>
            </div>
            <div className="space-y-4">
              {bars.map((bar) => (
                <BarDiagram key={bar.code} bar={bar} kerf={kerf} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}