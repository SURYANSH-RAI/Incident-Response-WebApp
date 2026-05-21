import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { listIncidents } from "@/lib/incidents";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SeverityBadge, StatusBadge, PriorityBadge } from "@/components/incident-badges";
import { Plus, FileText } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "My incidents — SentryDesk" }] }),
  component: DashboardPage,
});

function DashboardPage() {
  const { user, loading } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["my-incidents", user?.id],
    queryFn: () => listIncidents({ mine: true, userId: user!.id }),
    enabled: !!user,
  });

  if (!loading && !user) return <Navigate to="/auth" />;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">My Incidents</h1>
          <p className="text-sm text-muted-foreground">Tickets you've filed</p>
        </div>
        <Button asChild>
          <Link to="/incidents/new"><Plus className="h-4 w-4 mr-1" /> New incident</Link>
        </Button>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground text-sm">Loading…</p>
      ) : !data || data.length === 0 ? (
        <Card className="p-12 text-center">
          <FileText className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-3 font-medium">No incidents yet</p>
          <p className="text-sm text-muted-foreground">File your first ticket to get started.</p>
          <Button asChild className="mt-4"><Link to="/incidents/new">Create incident</Link></Button>
        </Card>
      ) : (
        <div className="space-y-2">
          {data.map((i) => (
            <Link
              key={i.id}
              to="/incidents/$id"
              params={{ id: i.id }}
              className="block rounded-lg border border-border bg-card p-4 hover:border-accent transition-colors"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <SeverityBadge value={i.severity} />
                    <PriorityBadge value={i.priority} />
                    <StatusBadge value={i.status} />
                  </div>
                  <h3 className="mt-2 font-medium truncate">{i.title}</h3>
                  <p className="text-sm text-muted-foreground line-clamp-1">{i.description}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {i.organization} · {i.service} · {formatDistanceToNow(new Date(i.created_at), { addSuffix: true })}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}