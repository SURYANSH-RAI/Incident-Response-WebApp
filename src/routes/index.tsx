import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { ShieldAlert, Zap, ListChecks, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SentryDesk — Incident Management" },
      { name: "description", content: "Triage, track, and resolve incidents with severity-aware workflows." },
    ],
  }),
  component: Landing,
});

function Landing() {
  const { user, loading } = useAuth();
  if (!loading && user) return <Navigate to="/dashboard" />;

  return (
    <div className="relative">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,var(--accent)/15%,transparent_60%)]" />
      <section className="container mx-auto px-4 py-24 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/50 px-3 py-1 text-xs text-muted-foreground mb-6">
          <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
          Status: All systems operational
        </div>
        <h1 className="text-5xl md:text-6xl font-bold tracking-tight">
          Incident response, <span className="text-accent">organised.</span>
        </h1>
        <p className="mt-5 mx-auto max-w-2xl text-lg text-muted-foreground">
          File tickets, triage by severity & priority, and keep your responders accountable —
          all from one slate-clean console.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Button asChild size="lg">
            <Link to="/auth">Get started</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/auth">Sign in</Link>
          </Button>
        </div>
      </section>

      <section className="container mx-auto px-4 pb-24 grid md:grid-cols-3 gap-4">
        {[
          { icon: ShieldAlert, title: "Severity-first triage", body: "P1–P4 priority alongside critical/high/medium/low severity routes the noise away." },
          { icon: ListChecks, title: "Full ticket lifecycle", body: "Open → in progress → resolved → closed, with comments, attachments and SLA due dates." },
          { icon: Users, title: "Two perspectives", body: "Users file & track their own. Admins see everything, assign responders, and close out." },
        ].map((f) => (
          <div key={f.title} className="rounded-xl border border-border bg-card p-6">
            <f.icon className="h-6 w-6 text-accent" />
            <h3 className="mt-4 font-semibold">{f.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{f.body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
