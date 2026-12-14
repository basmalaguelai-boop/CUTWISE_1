import { createFileRoute } from "@tanstack/react-router";
import LandingHeader from "@/components/landing/LandingHeader";
import LandingHero from "@/components/landing/LandingHero";
import LandingSteps from "@/components/landing/LandingSteps";
import LandingBuy from "@/components/landing/LandingBuy";

export const Route = createFileRoute("/")({
  component: LandingPage,
});

function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <LandingHeader />
      <main>
        <LandingHero />
        <LandingSteps />
        <LandingBuy />
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-[1180px] flex-wrap items-center justify-between gap-3 px-4 py-6 sm:px-6">
          <span className="microlabel text-muted-foreground">
            CUTWISE · cut &amp; offcut studio
          </span>
          <span className="num text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            Millimetres in · waste out
          </span>
        </div>
      </footer>
    </div>
  );
}