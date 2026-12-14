import { Link, useLocation } from "@tanstack/react-router";
import { LogOut, ShoppingCart } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";
import ProgressStrip from "@/components/ProgressStrip";
import WelcomeDialog from "@/components/WelcomeDialog";

const NAV = [
  { to: "/stock", label: "Stock", n: 1, exact: false },
  { to: "/orders", label: "Orders", n: 2, exact: false },
  { to: "/", label: "Plan cuts", n: 3, exact: true },
  { to: "/remnants", label: "Offcuts", n: 4, exact: false },
  { to: "/plans", label: "History", n: 5, exact: false },
];

// Not part of the numbered flow: used before anything is bought.
const TOOLS = [{ to: "/buy", label: "Buy & cut", icon: ShoppingCart }];

function isActive(pathname, item) {
  if (item.exact) return pathname === "/";
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <div className="relative h-7 w-7 shrink-0 border border-paper/30">
        <span className="absolute inset-y-0 left-1/2 w-px bg-signal" />
        <span className="absolute inset-x-0 top-1/2 h-px bg-paper/25" />
      </div>
      <div className="leading-none">
        <div className="font-mono text-[15px] font-semibold tracking-[0.26em] text-paper">
          CUTWISE
        </div>
        <div className="microlabel mt-1 text-paper/40">Cut &amp; offcut studio</div>
      </div>
    </div>
  );
}

function NavLinks({ pathname, onNavigate }) {
  return (
    <nav className="flex flex-col gap-0.5">
      {NAV.map((item) => {
        const active = isActive(pathname, item);
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={cn(
              "group flex items-center gap-3 rounded-[2px] px-3 py-2.5 text-sm transition-colors",
              active
                ? "bg-paper/10 text-paper"
                : "text-paper/55 hover:bg-paper/5 hover:text-paper/90",
            )}
          >
            <span
              className={cn(
                "num flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border text-[10px] font-semibold transition-colors",
                active
                  ? "border-signal bg-signal text-white"
                  : "border-paper/20 text-paper/45 group-hover:border-paper/40 group-hover:text-paper/70",
              )}
            >
              {item.n}
            </span>
            <span className="tracking-tight">{item.label}</span>
            {active && <span className="ml-auto h-1 w-1 rounded-full bg-signal" />}
          </Link>
        );
      })}

      <div className="my-3 h-px bg-paper/10" />

      {TOOLS.map((item) => {
        const active = isActive(pathname, item);
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={cn(
              "group flex items-center gap-3 rounded-[2px] px-3 py-2.5 text-sm transition-colors",
              active
                ? "bg-paper/10 text-paper"
                : "text-paper/55 hover:bg-paper/5 hover:text-paper/90",
            )}
          >
            <span
              className={cn(
                "flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border transition-colors",
                active
                  ? "border-signal bg-signal text-white"
                  : "border-paper/20 text-paper/45 group-hover:border-paper/40 group-hover:text-paper/70",
              )}
            >
              <Icon className="h-3 w-3" strokeWidth={2} />
            </span>
            <span className="tracking-tight">{item.label}</span>
            {active && <span className="ml-auto h-1 w-1 rounded-full bg-signal" />}
          </Link>
        );
      })}
    </nav>
  );
}

export default function AppShell({ children }) {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <WelcomeDialog />
      <div className="mx-auto flex w-full max-w-[1680px]">
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col justify-between border-r border-ink/60 bg-ink px-4 py-6 lg:flex">
          <div>
            <Brand />
            <div className="mt-8">
              <NavLinks pathname={pathname} />
            </div>
          </div>
          <div className="border-t border-paper/10 pt-4">
            <div className="microlabel mb-1 text-paper/35">Workspace</div>
            <div className="truncate text-xs text-paper/70">
              {user?.full_name || user?.email || "Workshop"}
            </div>
            <button
              type="button"
              onClick={() => logout()}
              className="mt-3 flex items-center gap-2 text-xs text-paper/45 transition-colors hover:text-paper"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              Sign out
            </button>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 border-b border-border bg-ink px-4 py-3 lg:hidden">
            <div className="flex items-center justify-between">
              <Brand />
              <button
                type="button"
                onClick={() => logout()}
                className="text-paper/50"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
            <div className="-mx-1 mt-3 flex gap-1 overflow-x-auto pb-0.5">
              {[...NAV, ...TOOLS].map((item) => {
                const active = isActive(pathname, item);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={cn(
                      "shrink-0 rounded-[2px] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors",
                      active ? "bg-paper/12 text-paper" : "text-paper/45",
                    )}
                  >
                    {item.n ? `${item.n} ${item.label}` : item.label}
                  </Link>
                );
              })}
            </div>
          </header>

          <ProgressStrip />

          <div className="px-4 py-6 sm:px-6 lg:px-10 lg:py-9">{children}</div>
        </main>
      </div>
    </div>
  );
}