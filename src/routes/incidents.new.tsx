import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PRIORITIES, SEVERITIES, type Priority, type Severity } from "@/lib/incidents";

export const Route = createFileRoute("/incidents/new")({
  head: () => ({ meta: [{ title: "New incident — SentryDesk" }] }),
  component: NewIncident,
});

const schema = z.object({
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().min(5).max(4000),
  organization: z.string().trim().min(1).max(120),
  service: z.string().trim().min(1).max(120),
});

function NewIncident() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    organization: "",
    service: "",
    severity: "medium" as Severity,
    priority: "p3" as Priority,
    due_at: "",
  });

  if (!loading && !user) return <Navigate to="/auth" />;

  const submit = async () => {
    const parsed = schema.safeParse(form);
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    setBusy(true);
    const { data, error } = await supabase
      .from("incidents")
      .insert({
        ...parsed.data,
        severity: form.severity,
        priority: form.priority,
        due_at: form.due_at ? new Date(form.due_at).toISOString() : null,
        reporter_id: user!.id,
      })
      .select("id")
      .single();
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Incident filed");
    navigate({ to: "/incidents/$id", params: { id: data.id } });
  };

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((s) => ({ ...s, [k]: v }));

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <Card>
        <CardHeader>
          <CardTitle>File an incident</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1">
            <Label>Title *</Label>
            <Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Brief summary of the issue" />
          </div>
          <div className="space-y-1">
            <Label>Description *</Label>
            <Textarea rows={5} value={form.description} onChange={(e) => set("description", e.target.value)} />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Organization *</Label>
              <Input value={form.organization} onChange={(e) => set("organization", e.target.value)} placeholder="Acme Corp" />
            </div>
            <div className="space-y-1">
              <Label>Service *</Label>
              <Input value={form.service} onChange={(e) => set("service", e.target.value)} placeholder="Billing API" />
            </div>
            <div className="space-y-1">
              <Label>Severity</Label>
              <Select value={form.severity} onValueChange={(v) => set("severity", v as Severity)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SEVERITIES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Priority</Label>
              <Select value={form.priority} onValueChange={(v) => set("priority", v as Priority)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((p) => <SelectItem key={p} value={p}>{p.toUpperCase()}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label>SLA due date</Label>
              <Input type="datetime-local" value={form.due_at} onChange={(e) => set("due_at", e.target.value)} />
            </div>
          </div>
          <Button onClick={submit} disabled={busy} className="w-full">File incident</Button>
        </CardContent>
      </Card>
    </div>
  );
}