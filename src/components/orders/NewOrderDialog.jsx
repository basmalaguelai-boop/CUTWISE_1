import { useState } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { base44 } from "@/api/base44Client";

const EMPTY_CUT = { material: "", length: "", quantity: "1", label: "" };

export default function NewOrderDialog({ open, onOpenChange, materials = [], onCreated }) {
  const [name, setName] = useState("");
  const [reference, setReference] = useState("");
  const [rows, setRows] = useState([{ ...EMPTY_CUT }]);
  const [busy, setBusy] = useState(false);

  const update = (index, patch) =>
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const validRows = rows.filter((row) => row.material.trim() && Number(row.length) > 0);

  function reset() {
    setName("");
    setReference("");
    setRows([{ ...EMPTY_CUT, material: materials[0] || "" }]);
  }

  async function submit() {
    if (!name.trim() || !validRows.length) return;
    setBusy(true);
    try {
      const order = await base44.entities.Order.create({
        name: name.trim(),
        reference: reference.trim(),
        status: "open",
        source: "manual",
      });
      await base44.entities.Cut.bulkCreate(
        validRows.map((row) => ({
          order_id: order.id,
          order_name: order.name,
          material: row.material.trim(),
          length: Number(row.length),
          quantity: Math.max(1, Math.round(Number(row.quantity) || 1)),
          label: row.label.trim(),
        })),
      );
      toast.success(`${order.name} added`);
      reset();
      onOpenChange(false);
      onCreated?.();
    } catch (error) {
      toast.error(error?.message || "Could not save the order");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-[2px] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="tracking-tight">New order</DialogTitle>
          <DialogDescription>
            Add the finished lengths you need. Quantities expand into individual pieces when the
            optimizer runs.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="order-name" className="text-xs font-medium">
              Order name
            </Label>
            <Input
              id="order-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="FRC drivetrain rails"
              className="mt-1.5 rounded-[2px]"
            />
          </div>
          <div>
            <Label htmlFor="order-ref" className="text-xs font-medium">
              Reference
            </Label>
            <Input
              id="order-ref"
              value={reference}
              onChange={(event) => setReference(event.target.value)}
              placeholder="JOB-2418"
              className="mt-1.5 rounded-[2px]"
            />
          </div>
        </div>

        <div className="mt-2 space-y-2">
          <div className="microlabel text-muted-foreground">Cuts</div>
          {rows.map((row, index) => (
            <div key={index} className="grid grid-cols-[minmax(0,1fr)_72px_52px_28px] gap-2">
              <Input
                list="cut-materials"
                value={row.material}
                onChange={(event) => update(index, { material: event.target.value })}
                placeholder="Material"
                className="rounded-[2px] text-xs"
              />
              <Input
                value={row.length}
                onChange={(event) => update(index, { length: event.target.value })}
                placeholder="mm"
                inputMode="numeric"
                className="num rounded-[2px] text-xs"
              />
              <Input
                value={row.quantity}
                onChange={(event) => update(index, { quantity: event.target.value })}
                placeholder="qty"
                inputMode="numeric"
                className="num rounded-[2px] text-xs"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-9 w-7 rounded-[2px] text-muted-foreground"
                onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}
                disabled={rows.length === 1}
                aria-label="Remove cut"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
          <datalist id="cut-materials">
            {materials.map((material) => (
              <option key={material} value={material} />
            ))}
          </datalist>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-[2px]"
            onClick={() =>
              setRows((prev) => [...prev, { ...EMPTY_CUT, material: prev[0]?.material || "" }])
            }
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Add cut
          </Button>
        </div>

        <DialogFooter>
          <Button variant="outline" className="rounded-[2px]" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            className="rounded-[2px] bg-ink text-paper hover:bg-ink/90"
            onClick={submit}
            disabled={busy || !name.trim() || !validRows.length}
          >
            {busy && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />}
            Save order
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}