import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useAuth } from "@/lib/auth";
import { listIncidents, severityRank, statusRank, type Severity, type Status, SEVERITIES, STATUSES } from "@/lib/incidents";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SeverityBadge, StatusBadge, PriorityBadge } from "@/components/incident-badges";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDistanceToNow } from "date-fns";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Admin — SentryDesk" }] }),
  component: AdminPage,
});

function AdminPage() {
  const { user, isAdmin, loading } = useAuth();
  const [sortBy, setSortBy] = useState<"severity" | "status" | "recent">("severity");
  const [sevFilter, setSevFilter] = useState<Severity | "all">("all");
  const [statusFilter, setStatusFilter] = useState<Status | "all">("all");

  const { data, isLoading } = useQuery({
    queryKey: ["all-incidents"],
    queryFn: () => listIncidents({}),
    enabled: !!user && isAdmin,
  });

  const filtered = useMemo(() => {
    if (!data) return [];
    const arr = data
      .filter((i) => sevFilter === "all" || i.severity === sevFilter)
      .filter((i) => statusFilter === "all" || i.status === statusFilter);
    if (sortBy === "severity") arr.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);
    else if (sortBy === "status") arr.sort((a, b) => statusRank[a.status] - statusRank[b.status]);
    return arr;
  }, [data, sortBy, sevFilter, statusFilter]);

  const stats = useMemo(() => {
    const s = { open: 0, in_progress: 0, resolved: 0, critical: 0 };
    data?.forEach((i) => {
      if (i.status in s) (s as Record<string, number>)[i.status]++;
      if (i.severity === "critical") s.critical++;
    });
    return s;
  }, [data]);

  if (!loading && !user) return <Navigate to="/auth" />;
  if (!loading && !isAdmin) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-xl font-semibold">Admins only</h1>
        <p className="text-muted-foreground text-sm mt-2">Your email isn't on the admin allowlist.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-1">Operations console</h1>
      <p className="text-sm text-muted-foreground mb-6">All incidents across organizations</p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <Stat label="Open" value={stats.open} tone="status-open" />
        <Stat label="In progress" value={stats.in_progress} tone="status-progress" />
        <Stat label="Resolved" value={stats.resolved} tone="status-resolved" />
        <Stat label="Critical" value={stats.critical} tone="severity-critical" />
      </div>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle className="text-base">Queue</CardTitle>
          <div className="flex items-center gap-2 flex-wrap">
            <Tabs value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
              <TabsList>
                <TabsTrigger value="severity">By severity</TabsTrigger>
                <TabsTrigger value="status">By status</TabsTrigger>
                <TabsTrigger value="recent">Recent</TabsTrigger>
              </TabsList>
            </Tabs>
            <Select value={sevFilter} onValueChange={(v) => setSevFilter(v as Severity | "all")}>
              <SelectTrigger className="w-[140px]"><SelectValue placeholder="Severity" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All severity</SelectItem>
                {SEVERITIES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as Status | "all")}>
              <SelectTrigger className="w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All status</SelectItem>
                {STATUSES.map((s) => <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground">No incidents match.</p>
          ) : (
            <div className="space-y-2">
              {filtered.map((i) => (
                <Link
                  key={i.id}
                  to="/incidents/$id"
                  params={{ id: i.id }}
                  className="grid grid-cols-12 gap-3 items-center rounded-lg border border-border bg-background/50 p-3 hover:border-accent transition-colors"
                >
                  <div className="col-span-12 md:col-span-6 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <SeverityBadge value={i.severity} />
                      <PriorityBadge value={i.priority} />
                      <StatusBadge value={i.status} />
                    </div>
                    <p className="font-medium truncate">{i.title}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {i.organization} · {i.service}
                    </p>
                  </div>
                  <div className="col-span-6 md:col-span-3 text-sm">
                    <p className="text-xs text-muted-foreground">Responder</p>
                    <p className="truncate">{i.responder_name ?? "Unassigned"}</p>
                  </div>
                  <div className="col-span-6 md:col-span-3 text-sm text-right">
                    <p className="text-xs text-muted-foreground">Filed</p>
                    <p>{formatDistanceToNow(new Date(i.created_at), { addSuffix: true })}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-muted-foreground uppercase tracking-wide">{label}</p>
      <p className="mt-1 text-3xl font-bold" style={{ color: `var(--${tone})` }}>{value}</p>
    </div>
  );
}