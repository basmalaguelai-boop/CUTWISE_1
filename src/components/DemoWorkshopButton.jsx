import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { loadDemoData } from "@/lib/server-fns";

export default function DemoWorkshopButton({
  onLoaded,
  variant = "outline",
  className,
  label = "Try with sample workshop",
}) {
  const demoFn = useServerFn(loadDemoData);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);

  async function load() {
    setBusy(true);
    try {
      const result = await demoFn();
      toast.success(
        `Sample workshop ready · ${result.orders} orders, ${result.cuts} cuts, ${result.stock} stock types`,
      );
      setOpen(false);
      await onLoaded?.();
    } catch (error) {
      toast.error(error?.message || "Could not load the sample workshop");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button
          variant={variant}
          size="sm"
          className={className || "rounded-[2px] border-border bg-card"}
          disabled={busy}
        >
          {busy ? (
            <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
          ) : (
            <Package className="mr-2 h-3.5 w-3.5" strokeWidth={2} />
          )}
          {label}
          <span className="ml-1.5 hidden text-[11px] font-normal opacity-55 md:inline">
            (30 orders, 6 stock types)
          </span>
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="rounded-[2px]">
        <AlertDialogHeader>
          <AlertDialogTitle>Load the sample workshop?</AlertDialogTitle>
          <AlertDialogDescription>
            This replaces your stock, orders, offcuts and history with a student robotics team's
            rack: 6 stock types, 5 offcuts and 30 realistic orders.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-[2px]">Cancel</AlertDialogCancel>
          <AlertDialogAction className="rounded-[2px]" onClick={load}>
            Load sample workshop
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}