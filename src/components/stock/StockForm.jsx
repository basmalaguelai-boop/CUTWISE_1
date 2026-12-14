import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { base44 } from "@/api/base44Client";

export default function StockForm({ materials = [], onSaved }) {
  const [form, setForm] = useState({
    material: "",
    length: "6000",
    quantity: "10",
    price_per_unit: "",
    location: "",
  });
  const [busy, setBusy] = useState(false);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    if (!form.material.trim() || !Number(form.length)) return;
    setBusy(true);
    try {
      await base44.entities.Stock.create({
        material: form.material.trim(),
        length: Number(form.length),
        quantity: Math.max(0, Math.round(Number(form.quantity) || 0)),
        price_per_unit: Number(form.price_per_unit) || 0,
        location: form.location.trim(),
      });
      toast.success("Stock added");
      setForm((prev) => ({ ...prev, quantity: "10", price_per_unit: "", location: "" }));
      onSaved?.();
    } catch (error) {
      toast.error(error?.message || "Could not add stock");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="grid gap-3 rounded-[2px] border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-6 lg:items-end"
    >
      <div className="lg:col-span-2">
        <Label htmlFor="stock-material" className="text-xs font-medium">
          Material
        </Label>
        <Input
          id="stock-material"
          list="stock-materials"
          value={form.material}
          onChange={set("material")}
          placeholder="Aluminium 6061 · 25×25"
          className="mt-1.5 rounded-[2px] text-sm"
        />
        <datalist id="stock-materials">
          {materials.map((material) => (
            <option key={material} value={material} />
          ))}
        </datalist>
      </div>
      <div>
        <Label htmlFor="stock-length" className="text-xs font-medium">
          Length mm
        </Label>
        <Input
          id="stock-length"
          value={form.length}
          onChange={set("length")}
          inputMode="numeric"
          className="num mt-1.5 rounded-[2px] text-sm"
        />
      </div>
      <div>
        <Label htmlFor="stock-qty" className="text-xs font-medium">
          Bars
        </Label>
        <Input
          id="stock-qty"
          value={form.quantity}
          onChange={set("quantity")}
          inputMode="numeric"
          className="num mt-1.5 rounded-[2px] text-sm"
        />
      </div>
      <div>
        <Label htmlFor="stock-price" className="text-xs font-medium">
          Price / bar
        </Label>
        <Input
          id="stock-price"
          value={form.price_per_unit}
          onChange={set("price_per_unit")}
          inputMode="decimal"
          placeholder="0.00"
          className="num mt-1.5 rounded-[2px] text-sm"
        />
      </div>
      <div className="flex gap-2">
        <div className="min-w-0 flex-1">
          <Label htmlFor="stock-location" className="text-xs font-medium">
            Location
          </Label>
          <Input
            id="stock-location"
            value={form.location}
            onChange={set("location")}
            placeholder="Rack A"
            className="mt-1.5 rounded-[2px] text-sm"
          />
        </div>
        <Button
          type="submit"
          size="icon"
          className="mt-5 h-9 w-9 shrink-0 rounded-[2px] bg-ink text-paper hover:bg-ink/90"
          disabled={busy}
          aria-label="Add stock"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
        </Button>
      </div>
    </form>
  );
}