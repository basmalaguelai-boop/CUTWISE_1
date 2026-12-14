import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

const HIDDEN_KEY = "cutwise.welcome.hidden";
const SKIP_KEY = "cutwise.welcome.skipped";

function StockArt() {
  return (
    <svg viewBox="0 0 72 56" className="h-14 w-full" aria-hidden="true">
      <rect x="6" y="10" width="60" height="8" fill="#16150F" />
      <rect x="6" y="24" width="60" height="8" fill="#16150F" opacity="0.7" />
      <rect x="6" y="38" width="60" height="8" fill="#16150F" opacity="0.45" />
    </svg>
  );
}

function OrderArt() {
  return (
    <svg viewBox="0 0 72 56" className="h-14 w-full" aria-hidden="true">
      <rect
        x="6"
        y="20"
        width="60"
        height="16"
        fill="none"
        stroke="#16150F"
        strokeWidth="1.5"
      />
      <line x1="26" y1="18" x2="26" y2="38" stroke="#E8541E" strokeWidth="1.75" />
      <line x1="45" y1="18" x2="45" y2="38" stroke="#E8541E" strokeWidth="1.75" />
      <line x1="58" y1="18" x2="58" y2="38" stroke="#E8541E" strokeWidth="1.75" />
    </svg>
  );
}

function PlanArt() {
  return (
    <svg viewBox="0 0 72 56" className="h-14 w-full" aria-hidden="true">
      <rect x="6" y="20" width="24" height="16" fill="#1F4E79" />
      <rect x="30" y="20" width="14" height="16" fill="#C1440E" />
      <rect x="44" y="20" width="10" height="16" fill="#4F6F52" />
      <rect
        x="54"
        y="20"
        width="12"
        height="16"
        fill="#E7E3DA"
        stroke="#16150F"
        strokeWidth="0.75"
        strokeDasharray="2 2"
      />
    </svg>
  );
}

const STEPS = [
  {
    n: 1,
    title: "Tell us what you have",
    body: "Your bars and sheets — the stock sitting on the rack.",
    Art: StockArt,
  },
  {
    n: 2,
    title: "Tell us what you need",
    body: "The pieces your jobs require, as a cut list.",
    Art: OrderArt,
  },
  {
    n: 3,
    title: "We plan the cuts",
    body: "CUTWISE uses leftover pieces first, then opens new bars only when it has to.",
    Art: PlanArt,
  },
];

export default function WelcomeDialog() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      if (window.localStorage.getItem(HIDDEN_KEY) === "1") return;
      if (window.sessionStorage.getItem(SKIP_KEY) === "1") return;
    } catch (error) {
      return;
    }
    setOpen(true);
  }, []);

  function skip() {
    try {
      window.sessionStorage.setItem(SKIP_KEY, "1");
    } catch (error) {
      // Ignore storage failures.
    }
    setOpen(false);
  }

  function hideForever() {
    try {
      window.localStorage.setItem(HIDDEN_KEY, "1");
    } catch (error) {
      // Ignore storage failures.
    }
    setOpen(false);
  }

  function start() {
    try {
      window.sessionStorage.setItem(SKIP_KEY, "1");
    } catch (error) {
      // Ignore storage failures.
    }
    setOpen(false);
    navigate({ to: "/stock" });
  }

  return (
    <Dialog open={open} onOpenChange={(value) => (value ? setOpen(true) : skip())}>
      <DialogContent className="max-w-2xl rounded-[2px] p-0">
        <div className="border-b border-border px-6 py-5">
          <div className="microlabel text-signal">Welcome to CUTWISE</div>
          <DialogTitle className="mt-2 text-xl font-semibold tracking-tight text-ink">
            Three steps to a plan with no waste
          </DialogTitle>
          <DialogDescription className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Here is the whole app in one screen. It takes a minute.
          </DialogDescription>
        </div>

        <div className="grid gap-5 px-6 py-5 sm:grid-cols-3">
          {STEPS.map((step) => (
            <div key={step.n}>
              <div className="rounded-[2px] border border-border bg-muted/40 px-2 py-3">
                <step.Art />
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="num text-[10px] font-semibold text-signal">
                  {String(step.n).padStart(2, "0")}
                </span>
                <h3 className="text-[13px] font-semibold leading-tight text-ink">{step.title}</h3>
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{step.body}</p>
            </div>
          ))}
        </div>

        <div className="border-t border-border bg-muted/30 px-6 py-4">
          <p className="text-[13px] leading-relaxed text-ink">
            Cutting jobs one by one wastes material. CUTWISE plans them together and remembers what
            is left.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={skip}
              className="text-[12px] text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-ink"
            >
              Skip
            </button>
            <button
              type="button"
              onClick={hideForever}
              className="text-[12px] text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-ink"
            >
              Don't show again
            </button>
          </div>
          <Button
            className="rounded-[2px] bg-signal text-white hover:bg-signal/90"
            onClick={start}
          >
            Start with stock
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}