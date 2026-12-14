import { Fragment, useEffect, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { Check, ChevronRight } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { cn } from "@/lib/utils";

const STEPS = [
  { n: 1, label: "Add stock", to: "/stock" },
  { n: 2, label: "Add orders", to: "/orders" },
  { n: 3, label: "Run the optimizer", to: "/planner" },
  { n: 4, label: "Confirm", to: "/plans" },
];

function currentStep(pathname) {
  if (pathname === "/stock") return 1;
  if (pathname === "/orders") return 2;
  if (pathname === "/planner") return 3;
  if (pathname.startsWith("/plans/")) return 4;
  return 0;
}

export default function ProgressStrip() {
  const { pathname } = useLocation();
  const [done, setDone] = useState({ 1: false, 2: false, 3: false, 4: false });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [stock, openOrders, plans, committed] = await Promise.all([
          base44.entities.Stock.list({ limit: 1 }),
          base44.entities.Order.filter({ status: "open" }, { limit: 1 }),
          base44.entities.Plan.list({ limit: 1 }),
          base44.entities.Plan.filter({ status: "committed" }, { limit: 1 }),
        ]);
        if (!alive) return;
        setDone({
          1: (stock?.items || []).length > 0,
          2: (openOrders?.items || []).length > 0,
          3: (plans?.items || []).length > 0,
          4: (committed?.items || []).length > 0,
        });
      } catch (error) {
        // The progress strip is a hint, never a blocker.
      }
    })();
    return () => {
      alive = false;
    };
  }, [pathname]);

  const current = currentStep(pathname);

  return (
    <div className="border-b border-border bg-card/60">
      <div className="flex items-center gap-0.5 overflow-x-auto px-4 py-2 sm:px-6 lg:px-10">
        <span className="microlabel mr-2 hidden shrink-0 text-muted-foreground sm:block">
          Setup
        </span>
        {STEPS.map((step, index) => {
          const isDone = done[step.n];
          const isCurrent = current === step.n;
          return (
            <Fragment key={step.n}>
              {index > 0 && (
                <ChevronRight className="h-3 w-3 shrink-0 text-border" strokeWidth={2} />
              )}
              <Link
                to={step.to}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-[2px] px-2 py-1 transition-colors",
                  isCurrent ? "bg-ink text-paper" : "hover:bg-muted",
                )}
              >
                <span
                  className={cn(
                    "flex h-4 w-4 items-center justify-center rounded-full border font-mono text-[9px] font-semibold",
                    isDone
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : isCurrent
                        ? "border-paper/40 text-paper"
                        : "border-border text-muted-foreground",
                  )}
                >
                  {isDone ? <Check className="h-2.5 w-2.5" strokeWidth={3.5} /> : step.n}
                </span>
                <span
                  className={cn(
                    "whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.12em]",
                    isCurrent
                      ? "text-paper"
                      : isDone
                        ? "text-ink"
                        : "text-muted-foreground",
                  )}
                >
                  {step.label}
                </span>
              </Link>
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}