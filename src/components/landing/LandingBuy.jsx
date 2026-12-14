import { Link } from "@tanstack/react-router";
import { ArrowRight, ShoppingCart } from "lucide-react";

export default function LandingBuy() {
  return (
    <section className="mx-auto w-full max-w-[1180px] px-4 py-14 sm:px-6 lg:py-16">
      <div className="grid gap-8 rounded-[2px] border border-border bg-card p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-center">
        <div>
          <span className="microlabel flex items-center gap-1.5 text-signal">
            <ShoppingCart className="h-3 w-3" strokeWidth={2.5} />
            Before you buy
          </span>
          <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Not sure which length to buy?
          </h2>
          <p className="mt-3 max-w-lg text-[14px] leading-relaxed text-muted-foreground">
            Give it the sizes you need and it compares every length in your store: which one to buy,
            how many, and how to cut it so the leftovers stay usable.
          </p>
          <Link
            to="/buy"
            className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-ink underline decoration-signal/50 underline-offset-4 transition-colors hover:text-signal"
          >
            Compare the lengths
            <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
          </Link>
        </div>

        <div className="rounded-[2px] border border-border bg-background p-4">
          <div className="microlabel text-muted-foreground">Example</div>
          <div className="num mt-2 font-mono text-xl font-semibold tracking-tight text-ink">
            2 × 4000 mm
          </div>
          <div className="num mt-1 text-[11px] uppercase tracking-wider text-muted-foreground">
            9 pieces · 82.5% used
          </div>
          <div className="mt-4 flex items-end justify-between border-t border-border pt-3">
            <span className="microlabel text-muted-foreground">Instead of</span>
            <span className="num text-[11px] text-muted-foreground line-through">2 × 6000 mm</span>
          </div>
          <div className="mt-2 flex items-end justify-between">
            <span className="microlabel text-muted-foreground">You save</span>
            <span className="num font-mono text-lg font-semibold text-signal">AED 18</span>
          </div>
        </div>
      </div>
    </section>
  );
}