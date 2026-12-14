import { useCallback, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, Recycle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/PageHeader";
import StatTile from "@/components/StatTile";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import RemnantForm from "@/components/remnants/RemnantForm";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { dateTime, mm } from "@/lib/format";
import { cn } from "@/lib/utils";
import useSafeLoad from "@/hooks/useSafeLoad";

export const Route = createFileRoute("/_authed/remnants")({
  component: OffcutsPage,
  head: () => ({ meta: [{ title: "Offcuts · CUTWISE" }] }),
});

const STATUS_STYLE = {
  available: "bg-ink text-paper",
  consumed: "bg-muted text-muted-foreground",
  scrapped: "bg-destructive/10 text-destructive",
};

function focusOffcutForm() {
  const node = document.getElementById("offcut-form");
  node?.scrollIntoView({ behavior: "smooth", block: "center" });
  node?.querySelector("input")?.focus();
}

function OffcutsPage() {
  const loader = useCallback(async () => {
    const [remnantPage, stockList] = await Promise.all([
      base44.entities.Remnant.list({ sort: "-created_date", limit: 500 }),
      base44.entities.Stock.list(),
    ]);
    return {
      items: remnantPage?.items || [],
      stock: stockList || [],
    };
  }, []);

  const { data, loading, error, reload } = useSafeLoad(loader);

  const items = data?.items || [];
  const stock = data?.stock || [];

  const materials = useMemo(() => {
    const set = new Set(stock.map((item) => item.material));
    items.forEach((item) => set.add(item.material));
    return [...set].filter(Boolean).sort();
  }, [stock, items]);

  // Every counter below comes from this one list, so the numbers can never disagree.
  const available = items.filter((item) => item.status === "available");
  const consumed = items.filter((item) => item.status === "consumed");
  const scrapped = items.filter((item) => item.status === "scrapped");
  const availableMm = available.reduce((sum, item) => sum + Number(item.length || 0), 0);
  const longest = available.reduce((max, item) => Math.max(max, Number(item.length || 0)), 0);

  async function setStatus(item, status) {
    await base44.entities.Remnant.update(item.id, { status });
    reload();
  }

  async function remove(item) {
    await base44.entities.Remnant.delete(item.id);
    toast.success("Offcut removed");
    reload();
  }

  return (
    <div>
      <PageHeader
        eyebrow="Step 4 · Offcuts"
        title="Offcut rack"
        description="Every offcut long enough to keep lands here when a plan is confirmed. The optimizer consumes these pieces before it opens a new bar."
      />

      {loading && !data ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading offcuts…
        </div>
      ) : error ? (
        <ErrorState title="Offcuts could not load" message={error} onRetry={reload} />
      ) : (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile
              label="Available"
              value={mm(available.length)}
              unit="pieces"
              hint={`${mm(availableMm)} mm usable`}
              emphasis
            />
            <StatTile label="Consumed" value={mm(consumed.length)} unit="pieces" hint="used in a plan" />
            <StatTile label="Scrapped" value={mm(scrapped.length)} unit="pieces" hint="too short to keep" />
            <StatTile label="Longest" value={mm(longest)} unit="mm" />
          </div>

          <div id="offcut-form" className="mb-5">
            <RemnantForm materials={materials} onSaved={reload} />
          </div>

          {!items.length ? (
            <EmptyState
              icon={Recycle}
              title="Nothing in the offcut rack yet"
              message="Confirm a plan and its keepable offcuts appear here. You can also log a piece you already have."
            >
              <Button
                size="sm"
                className="rounded-[2px] bg-ink text-paper hover:bg-ink/90"
                onClick={focusOffcutForm}
              >
                Log an offcut
              </Button>
            </EmptyState>
          ) : (
            <div className="overflow-hidden rounded-[2px] border border-border bg-card">
              <div className="hidden grid-cols-[minmax(0,1fr)_92px_minmax(0,140px)_92px_minmax(0,160px)_64px] gap-3 border-b border-border px-4 py-2 md:grid">
                <span className="microlabel text-muted-foreground">Material</span>
                <span className="microlabel text-right text-muted-foreground">Length</span>
                <span className="microlabel text-muted-foreground">Location</span>
                <span className="microlabel text-center text-muted-foreground">Status</span>
                <span className="microlabel text-muted-foreground">Source</span>
                <span />
              </div>

              {items.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-[minmax(0,1fr)_72px_28px] items-center gap-3 border-b border-border px-4 py-2.5 last:border-b-0 md:grid-cols-[minmax(0,1fr)_92px_minmax(0,140px)_92px_minmax(0,160px)_64px]"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-ink">{item.material}</div>
                    <div className="num text-[10px] text-muted-foreground md:hidden">
                      {mm(item.length)} mm · {item.location || "no location"}
                    </div>
                  </div>
                  <div className="num hidden text-right text-[12px] font-medium text-ink md:block">
                    {mm(item.length)}
                  </div>
                  <div className="hidden truncate text-[11px] text-muted-foreground md:block">
                    {item.location || "—"}
                  </div>
                  <div className="flex justify-start md:justify-center">
                    <button
                      type="button"
                      onClick={() =>
                        setStatus(item, item.status === "available" ? "scrapped" : "available")
                      }
                      className={cn(
                        "rounded-[2px] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.12em]",
                        STATUS_STYLE[item.status] || STATUS_STYLE.available,
                      )}
                      title={item.status === "available" ? "Mark as scrapped" : "Mark as available"}
                    >
                      {item.status}
                    </button>
                  </div>
                  <div className="num hidden truncate text-[10px] text-muted-foreground md:block">
                    {item.note || dateTime(item.created_date)}
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(item)}
                    className="justify-self-end text-muted-foreground transition-colors hover:text-destructive"
                    aria-label="Delete offcut"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}