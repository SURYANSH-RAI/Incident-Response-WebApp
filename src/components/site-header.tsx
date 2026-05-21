import { Link, useRouterState } from "@tanstack/react-router";
import { ShieldAlert, LogOut, LayoutDashboard, ShieldCheck, Plus } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const { user, isAdmin, signOut } = useAuth();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const navItem = (to: string, label: string, icon: React.ReactNode) => (
    <Link
      to={to}
      className={cn(
        "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
        path === to
          ? "bg-secondary text-secondary-foreground"
          : "text-muted-foreground hover:text-foreground hover:bg-secondary/60",
      )}
    >
      {icon}
      {label}
    </Link>
  );

  return (
    <header className="border-b border-border bg-card/40 backdrop-blur sticky top-0 z-40">
      <div className="container mx-auto flex h-14 items-center gap-4 px-4">
        <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid place-items-center h-8 w-8 rounded-md bg-accent text-accent-foreground">
            <ShieldAlert className="h-4 w-4" />
          </span>
          <span>Sentry<span className="text-accent">Desk</span></span>
        </Link>

        {user && (
          <nav className="hidden md:flex items-center gap-1 ml-4">
            {navItem("/dashboard", "My Incidents", <LayoutDashboard className="h-4 w-4" />)}
            {navItem("/incidents/new", "New", <Plus className="h-4 w-4" />)}
            {isAdmin && navItem("/admin", "Admin", <ShieldCheck className="h-4 w-4" />)}
          </nav>
        )}

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <>
              <span className="hidden sm:inline text-xs text-muted-foreground max-w-[160px] truncate">
                {user.email}
              </span>
              <Button variant="ghost" size="sm" onClick={() => signOut()}>
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Button asChild size="sm">
              <Link to="/auth">Sign in</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}