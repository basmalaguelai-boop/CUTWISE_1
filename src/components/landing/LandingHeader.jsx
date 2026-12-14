import { Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/AuthContext";

export default function LandingHeader() {
  const { isAuthenticated } = useAuth();

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-[1180px] items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-3">
          <span className="relative h-7 w-7 shrink-0 border border-ink/25">
            <span className="absolute inset-y-0 left-1/2 w-px bg-signal" />
            <span className="absolute inset-x-0 top-1/2 h-px bg-ink/20" />
          </span>
          <span className="leading-none">
            <span className="block font-mono text-[15px] font-semibold tracking-[0.26em] text-ink">
              CUTWISE
            </span>
            <span className="microlabel mt-1 block text-muted-foreground">
              Cut &amp; offcut studio
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-4">
          {!isAuthenticated && (
            <Link
              to="/login"
              className="px-2 text-sm text-muted-foreground transition-colors hover:text-ink"
            >
              Sign in
            </Link>
          )}
          <Link
            to="/planner"
            className="rounded-[2px] bg-ink px-4 py-2 text-sm font-medium text-paper transition-colors hover:bg-ink/90"
          >
            Open the workshop
          </Link>
        </div>
      </div>
    </header>
  );
}