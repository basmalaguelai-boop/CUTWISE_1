import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { base44 } from "@/api/base44Client";

export default function RemnantForm({ materials = [], onSaved }) {
  const [form, setForm] = useState({ material: "", length: "", location: "", note: "" });
  const [busy, setBusy] = useState(false);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    if (!form.material.trim() || !Number(form.length)) return;
    setBusy(true);
    try {
      await base44.entities.Remnant.create({
        material: form.material.trim(),
        length: Number(form.length),
        location: form.location.trim(),
        note: form.note.trim(),
        status: "available",
      });
      toast.success("Remnant logged");
      setForm({ material: form.material, length: "", location: form.location, note: "" });
      onSaved?.();
    } catch (error) {
      toast.error(error?.message || "Could not save the remnant");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="grid gap-3 rounded-[2px] border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
    >
      <div className="lg:col-span-2">
        <Label htmlFor="rem-material" className="text-xs font-medium">
          Material
        </Label>
        <Input
          id="rem-material"
          list="rem-materials"
          value={form.material}
          onChange={set("material")}
          placeholder="Aluminium 6061 · 25×25"
          className="mt-1.5 rounded-[2px] text-sm"
        />
        <datalist id="rem-materials">
          {materials.map((material) => (
            <option key={material} value={material} />
          ))}
        </datalist>
      </div>
      <div>
        <Label htmlFor="rem-length" className="text-xs font-medium">
          Length mm
        </Label>
        <Input
          id="rem-length"
          value={form.length}
          onChange={set("length")}
          inputMode="numeric"
          className="num mt-1.5 rounded-[2px] text-sm"
        />
      </div>
      <div>
        <Label htmlFor="rem-location" className="text-xs font-medium">
          Location
        </Label>
        <Input
          id="rem-location"
          value={form.location}
          onChange={set("location")}
          placeholder="Rack A · shelf 3"
          className="mt-1.5 rounded-[2px] text-sm"
        />
      </div>
      <div className="flex gap-2">
        <div className="min-w-0 flex-1">
          <Label htmlFor="rem-note" className="text-xs font-medium">
            Note
          </Label>
          <Input
            id="rem-note"
            value={form.note}
            onChange={set("note")}
            placeholder="optional"
            className="mt-1.5 rounded-[2px] text-sm"
          />
        </div>
        <Button
          type="submit"
          size="icon"
          className="mt-5 h-9 w-9 shrink-0 rounded-[2px] bg-ink text-paper hover:bg-ink/90"
          disabled={busy}
          aria-label="Add remnant"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
        </Button>
      </div>
    </form>
  );
}