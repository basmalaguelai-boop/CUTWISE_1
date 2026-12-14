import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import CutPreview from "@/components/landing/CutPreview";

export default function LandingHero() {
  return (
    <section className="mx-auto grid w-full max-w-[1180px] gap-10 px-4 pb-14 pt-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-center lg:gap-14 lg:pb-20 lg:pt-16">
      <div>
        <span className="microlabel inline-block border border-border bg-card px-2 py-1 text-muted-foreground">
          For metal workshops
        </span>

        <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-ink sm:text-5xl">
          Every bar, cut with
          <br />
          nothing wasted.
        </h1>

        <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
          CUTWISE turns your cut lists into one cutting plan: it fits the pieces on the shortest
          bars, uses the offcuts you already keep, and shows the money you save before you buy a
          thing.
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Link
            to="/planner"
            className="inline-flex items-center gap-2 rounded-[2px] bg-signal px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-signal/90"
          >
            Open the workshop
            <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
          </Link>
          <Link
            to="/buy"
            className="inline-flex items-center gap-2 rounded-[2px] border border-border bg-card px-5 py-3 text-sm font-medium text-ink transition-colors hover:border-ink/30"
          >
            Just need to cut a piece?
          </Link>
        </div>

        <p className="num mt-4 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          Free to try · sample workshop included
        </p>
      </div>

      <CutPreview />
    </section>
  );
}