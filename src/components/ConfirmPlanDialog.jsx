import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Check, Loader2 } from "lucide-react";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { commitPlan } from "@/lib/server-fns";

export default function ConfirmPlanDialog({ plan, onCommitted }) {
  const commitFn = useServerFn(commitPlan);
  const [location, setLocation] = useState("Rack A");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      const result = await commitFn({
        data: { plan_id: plan.id, location: location.trim() || "Rack" },
      });
      toast.success(
        `Plan committed · ${result.remnants_saved} offcuts kept, ${result.bars_taken} bars taken from stock`,
      );
      setOpen(false);
      onCommitted?.();
    } catch (error) {
      toast.error(error?.message || "Could not commit the plan");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="rounded-[2px] bg-signal text-white hover:bg-signal/90">
          <Check className="mr-2 h-3.5 w-3.5" strokeWidth={2.5} />
          Confirm plan
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-[2px] sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="tracking-tight">Commit this plan</DialogTitle>
          <DialogDescription>
            Bars used are taken out of stock, remnants used are marked consumed, and every offcut of
            at least {plan.min_offcut} mm goes into the remnant inventory. The orders are marked done.
          </DialogDescription>
        </DialogHeader>
        <div className="mt-1">
          <Label htmlFor="remnant-location" className="text-xs font-medium">
            Where will you store the offcuts?
          </Label>
          <Input
            id="remnant-location"
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            placeholder="Rack A · shelf 3"
            className="mt-1.5 rounded-[2px]"
          />
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-[2px]" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            className="rounded-[2px] bg-ink text-paper hover:bg-ink/90"
            onClick={submit}
            disabled={busy}
          >
            {busy && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />}
            Commit plan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}