import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SeverityBadge, StatusBadge, PriorityBadge } from "@/components/incident-badges";
import { PRIORITIES, SEVERITIES, STATUSES, type Priority, type Severity, type Status } from "@/lib/incidents";
import { formatDistanceToNow, format } from "date-fns";
import { Paperclip, Send, Upload } from "lucide-react";

export const Route = createFileRoute("/incidents/$id")({
  head: () => ({ meta: [{ title: "Incident — SentryDesk" }] }),
  component: IncidentDetail,
});

function IncidentDetail() {
  const { id } = Route.useParams();
  const { user, isAdmin, loading } = useAuth();
  const qc = useQueryClient();
  const [comment, setComment] = useState("");
  const [feedback, setFeedback] = useState("");

  const { data: inc } = useQuery({
    queryKey: ["incident", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("incidents").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: comments } = useQuery({
    queryKey: ["comments", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("incident_comments")
        .select("*, profiles(display_name, email)")
        .eq("incident_id", id)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!user,
  });

  const { data: atts } = useQuery({
    queryKey: ["atts", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("incident_attachments")
        .select("*")
        .eq("incident_id", id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!user,
  });

  if (!loading && !user) return <Navigate to="/auth" />;
  if (!inc) return <div className="container mx-auto px-4 py-8 text-muted-foreground">Loading…</div>;

  const isReporter = inc.reporter_id === user?.id;

  const update = async (patch: Partial<{
    status: Status;
    severity: Severity;
    priority: Priority;
    responder_name: string | null;
    responder_id: string | null;
    feedback: string;
  }>) => {
    const { error } = await supabase.from("incidents").update(patch).eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["incident", id] });
    qc.invalidateQueries({ queryKey: ["all-incidents"] });
    qc.invalidateQueries({ queryKey: ["my-incidents", user?.id] });
    toast.success("Updated");
  };

  const submitComment = async () => {
    if (!comment.trim()) return;
    const { error } = await supabase.from("incident_comments").insert({
      incident_id: id,
      author_id: user!.id,
      body: comment.trim(),
    });
    if (error) return toast.error(error.message);
    setComment("");
    qc.invalidateQueries({ queryKey: ["comments", id] });
  };

  const submitFeedback = async () => {
    if (!feedback.trim()) return;
    await update({ feedback: feedback.trim() });
    setFeedback("");
  };

  const upload = async (file: File) => {
    const path = `${user!.id}/${id}/${Date.now()}-${file.name}`;
    const { error: upErr } = await supabase.storage.from("attachments").upload(path, file);
    if (upErr) return toast.error(upErr.message);
    const { error } = await supabase.from("incident_attachments").insert({
      incident_id: id,
      uploader_id: user!.id,
      storage_path: path,
      file_name: file.name,
      mime_type: file.type,
      size_bytes: file.size,
    });
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["atts", id] });
    toast.success("Attached");
  };

  const download = async (path: string, name: string) => {
    const { data, error } = await supabase.storage.from("attachments").createSignedUrl(path, 60);
    if (error) return toast.error(error.message);
    const a = document.createElement("a");
    a.href = data.signedUrl;
    a.download = name;
    a.click();
  };

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8 grid lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <SeverityBadge value={inc.severity} />
              <PriorityBadge value={inc.priority} />
              <StatusBadge value={inc.status} />
            </div>
            <CardTitle className="text-2xl">{inc.title}</CardTitle>
            <p className="text-sm text-muted-foreground">
              {inc.organization} · {inc.service} · filed {formatDistanceToNow(new Date(inc.created_at), { addSuffix: true })}
            </p>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap text-sm">{inc.description}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Activity</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {comments?.length === 0 && <p className="text-sm text-muted-foreground">No comments yet.</p>}
            {comments?.map((c) => {
              const p = c.profiles as { display_name?: string | null; email?: string | null } | null;
              return (
                <div key={c.id} className="rounded-md border border-border bg-secondary/30 p-3">
                  <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                    <span className="font-medium text-foreground">{p?.display_name ?? p?.email ?? "User"}</span>
                    <span>{formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}</span>
                  </div>
                  <p className="text-sm whitespace-pre-wrap">{c.body}</p>
                </div>
              );
            })}
            <div className="flex gap-2 pt-2">
              <Textarea rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Add a comment…" />
              <Button onClick={submitComment} size="icon" className="self-end"><Send className="h-4 w-4" /></Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Paperclip className="h-4 w-4" /> Attachments</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {atts?.length === 0 && <p className="text-sm text-muted-foreground">No files attached.</p>}
            {atts?.map((a) => (
              <button
                key={a.id}
                onClick={() => download(a.storage_path, a.file_name)}
                className="block w-full text-left rounded-md border border-border px-3 py-2 text-sm hover:bg-secondary/60"
              >
                {a.file_name} <span className="text-xs text-muted-foreground">· {a.size_bytes ? Math.round(a.size_bytes / 1024) + " KB" : ""}</span>
              </button>
            ))}
            <label className="inline-flex items-center gap-2 cursor-pointer text-sm text-accent">
              <Upload className="h-4 w-4" /> Upload file
              <input type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); }} />
            </label>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Details</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Row label="Responder" value={inc.responder_name ?? "Unassigned"} />
            <Row label="SLA due" value={inc.due_at ? format(new Date(inc.due_at), "PP p") : "—"} />
            <Row label="Updated" value={formatDistanceToNow(new Date(inc.updated_at), { addSuffix: true })} />
          </CardContent>
        </Card>

        {isAdmin && (
          <Card>
            <CardHeader><CardTitle className="text-base">Admin controls</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label>Status</Label>
                <Select value={inc.status} onValueChange={(v) => update({ status: v as Status })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{s.replace("_", " ")}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Severity</Label>
                <Select value={inc.severity} onValueChange={(v) => update({ severity: v as Severity })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{SEVERITIES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Priority</Label>
                <Select value={inc.priority} onValueChange={(v) => update({ priority: v as Priority })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PRIORITIES.map((p) => <SelectItem key={p} value={p}>{p.toUpperCase()}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Responder name</Label>
                <Input
                  defaultValue={inc.responder_name ?? ""}
                  onBlur={(e) => e.target.value !== (inc.responder_name ?? "") && update({ responder_name: e.target.value || null, responder_id: user!.id })}
                  placeholder="Assign someone"
                />
              </div>
            </CardContent>
          </Card>
        )}

        {isReporter && (inc.status === "resolved" || inc.status === "closed") && (
          <Card>
            <CardHeader><CardTitle className="text-base">Your feedback</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {inc.feedback ? (
                <p className="text-sm whitespace-pre-wrap rounded-md bg-secondary/40 p-3">{inc.feedback}</p>
              ) : (
                <>
                  <Textarea rows={3} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="How was the resolution?" />
                  <Button size="sm" onClick={submitFeedback}>Submit feedback</Button>
                </>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-right">{value}</span>
    </div>
  );
}