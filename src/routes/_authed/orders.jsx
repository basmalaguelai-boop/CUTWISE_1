import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ChevronDown, FileUp, Loader2, Plus, Trash2 } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import NewOrderDialog from "@/components/orders/NewOrderDialog";
import { Button } from "@/components/ui/button";
import { base44 } from "@/api/base44Client";
import { importCuts } from "@/lib/server-fns";
import { mm } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/orders")({
  component: OrdersPage,
  head: () => ({ meta: [{ title: "Orders · CUTWISE" }] }),
});

function splitLine(line) {
  const cells = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        current += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      cells.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current);
  return cells.map((cell) => cell.trim());
}

function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length);
  if (!lines.length) return [];
  const first = lines[0].toLowerCase();
  const start = first.includes("material") && first.includes("length") ? 1 : 0;
  const rows = [];
  for (let i = start; i < lines.length; i += 1) {
    const [order, material, length, quantity, label] = splitLine(lines[i]);
    const parsedLength = Number(String(length || "").replace(/[^0-9.]/g, ""));
    const parsedQty = Math.round(Number(String(quantity || "1").replace(/[^0-9.]/g, "")) || 1);
    if (!order || !material || !parsedLength) continue;
    rows.push({
      order,
      material,
      length: parsedLength,
      quantity: Math.min(500, Math.max(1, parsedQty)),
      label: label || "",
    });
  }
  return rows;
}

function OrdersPage() {
  const importFn = useServerFn(importCuts);
  const fileRef = useRef(null);

  const [orders, setOrders] = useState([]);
  const [cutsByOrder, setCutsByOrder] = useState({});
  const [stock, setStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [importing, setImporting] = useState(false);
  const [expanded, setExpanded] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    const [orderPage, stockList] = await Promise.all([
      base44.entities.Order.list({ sort: "-created_date", limit: 300 }),
      base44.entities.Stock.list(),
    ]);
    const orderList = orderPage?.items || [];
    const ids = orderList.map((order) => order.id);
    const cuts = ids.length
      ? (await base44.entities.Cut.filter({ order_id: { $in: ids } }, { limit: 2000 })).items || []
      : [];
    const grouped = {};
    for (const cut of cuts) {
      if (!grouped[cut.order_id]) grouped[cut.order_id] = [];
      grouped[cut.order_id].push(cut);
    }
    setOrders(orderList);
    setCutsByOrder(grouped);
    setStock(stockList || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const materials = useMemo(() => {
    const set = new Set(stock.map((item) => item.material));
    Object.values(cutsByOrder)
      .flat()
      .forEach((cut) => set.add(cut.material));
    return [...set].filter(Boolean).sort();
  }, [stock, cutsByOrder]);

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImporting(true);
    try {
      const rows = parseCsv(await file.text());
      if (!rows.length) {
        toast.error("No usable rows. Expected: order, material, length, quantity, label");
        return;
      }
      const result = await importFn({ data: { rows } });
      toast.success(`Imported ${result.cuts} cuts across ${result.orders} orders`);
      await load();
    } catch (error) {
      toast.error(error?.message || "Import failed");
    } finally {
      setImporting(false);
    }
  }

  async function removeOrder(order) {
    await base44.entities.Cut.deleteMany({ order_id: order.id });
    await base44.entities.Order.delete(order.id);
    toast.success("Order removed");
    load();
  }

  async function toggleStatus(order) {
    await base44.entities.Order.update(order.id, {
      status: order.status === "open" ? "done" : "open",
    });
    load();
  }

  const toggleOpen = (id) =>
    setExpanded((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <div>
      <PageHeader
        eyebrow="Orders"
        title="Cut lists"
        description="Every order holds the finished lengths you need. CSV columns: order, material, length, quantity, label."
        actions={
          <>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleFile}
            />
            <Button
              variant="outline"
              size="sm"
              className="rounded-[2px] border-border bg-card"
              onClick={() => fileRef.current?.click()}
              disabled={importing}
            >
              {importing ? (
                <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileUp className="mr-2 h-3.5 w-3.5" strokeWidth={2} />
              )}
              Import CSV
            </Button>
            <Button
              size="sm"
              className="rounded-[2px] bg-ink text-paper hover:bg-ink/90"
              onClick={() => setShowNew(true)}
            >
              <Plus className="mr-2 h-3.5 w-3.5" strokeWidth={2} />
              New order
            </Button>
          </>
        }
      />

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading orders…
        </div>
      ) : !orders.length ? (
        <div className="rounded-[2px] border border-dashed border-border bg-card px-6 py-14 text-center">
          <h2 className="text-base font-semibold text-ink">No orders yet</h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">
            Add an order by hand, import a CSV cut list, or load the demo workshop from the planner.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-[2px] border border-border bg-card">
          {orders.map((order) => {
            const cuts = cutsByOrder[order.id] || [];
            const totalMm = cuts.reduce(
              (sum, cut) => sum + Number(cut.length || 0) * Number(cut.quantity || 0),
              0,
            );
            const pieces = cuts.reduce((sum, cut) => sum + Number(cut.quantity || 0), 0);
            const open = expanded.includes(order.id);
            return (
              <div key={order.id} className="border-b border-border last:border-b-0">
                <div className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleOpen(order.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                        open && "rotate-180",
                      )}
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-ink">
                        {order.name}
                      </span>
                      <span className="num block text-[10px] uppercase tracking-wider text-muted-foreground">
                        {order.reference || "no ref"} · {pieces} cuts
                      </span>
                    </span>
                  </button>
                  <span className="num hidden shrink-0 text-[11px] text-muted-foreground sm:block">
                    {mm(totalMm)} mm
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleStatus(order)}
                    className={cn(
                      "shrink-0 rounded-[2px] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.12em] transition-colors",
                      order.status === "done"
                        ? "bg-muted text-muted-foreground hover:bg-muted/70"
                        : "bg-ink text-paper hover:bg-ink/85",
                    )}
                  >
                    {order.status === "done" ? "done" : "open"}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeOrder(order)}
                    className="shrink-0 text-muted-foreground transition-colors hover:text-destructive"
                    aria-label="Delete order"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {open && (
                  <div className="flex flex-wrap gap-1.5 border-t border-border bg-muted/30 px-4 py-3">
                    {cuts.length ? (
                      cuts.map((cut) => (
                        <span
                          key={cut.id}
                          className="flex items-baseline gap-1.5 rounded-[2px] border border-border bg-card px-2 py-1"
                        >
                          <span className="num text-[11px] font-medium text-ink">
                            {cut.length} mm
                          </span>
                          <span className="num text-[10px] text-muted-foreground">
                            ×{cut.quantity}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            {cut.material}
                            {cut.label ? ` · ${cut.label}` : ""}
                          </span>
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground">No cuts on this order.</span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <NewOrderDialog
        open={showNew}
        onOpenChange={setShowNew}
        materials={materials}
        onCreated={load}
      />
    </div>
  );
}