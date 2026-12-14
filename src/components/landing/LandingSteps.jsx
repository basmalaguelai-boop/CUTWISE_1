const STEPS = [
  {
    n: 1,
    title: "List your store",
    body: "The bars you keep, their length and price. Everything else is measured against it — and anything at three bars or fewer is flagged before a job runs dry.",
  },
  {
    n: 2,
    title: "Add the cut lists",
    body: "Type them, import a CSV, or start from the sample workshop's thirty realistic orders.",
  },
  {
    n: 3,
    title: "Run the plan",
    body: "One pass pools every order, fills your offcuts first, and reports the bars and dirhams you saved.",
  },
];

export default function LandingSteps() {
  return (
    <section className="border-y border-border bg-card/60">
      <div className="mx-auto w-full max-w-[1180px] px-4 py-14 sm:px-6 lg:py-16">
        <span className="microlabel text-muted-foreground">How it works</span>

        <div className="mt-6 grid gap-6 sm:grid-cols-3">
          {STEPS.map((step) => (
            <div key={step.n} className="border-t-2 border-ink pt-4">
              <span className="num font-mono text-[11px] font-semibold tracking-[0.16em] text-signal">
                {String(step.n).padStart(2, "0")}
              </span>
              <h3 className="mt-2 text-base font-semibold tracking-tight text-ink">{step.title}</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{step.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}