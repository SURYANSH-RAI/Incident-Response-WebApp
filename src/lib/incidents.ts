import { supabase } from "@/integrations/supabase/client";

export type Severity = "critical" | "high" | "medium" | "low";
export type Priority = "p1" | "p2" | "p3" | "p4";
export type Status = "open" | "in_progress" | "resolved" | "closed";

export const SEVERITIES: Severity[] = ["critical", "high", "medium", "low"];
export const PRIORITIES: Priority[] = ["p1", "p2", "p3", "p4"];
export const STATUSES: Status[] = ["open", "in_progress", "resolved", "closed"];

export const severityRank: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };
export const statusRank: Record<Status, number> = { open: 0, in_progress: 1, resolved: 2, closed: 3 };

export async function listIncidents(opts: { mine?: boolean; userId?: string }) {
  let q = supabase.from("incidents").select("*").order("created_at", { ascending: false });
  if (opts.mine && opts.userId) q = q.eq("reporter_id", opts.userId);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}