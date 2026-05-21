import { cn } from "@/lib/utils";

type Severity = "critical" | "high" | "medium" | "low";
type Priority = "p1" | "p2" | "p3" | "p4";
type Status = "open" | "in_progress" | "resolved" | "closed";

const sevMap: Record<Severity, string> = {
  critical: "bg-[var(--severity-critical)]/15 text-[var(--severity-critical)] border-[var(--severity-critical)]/40",
  high: "bg-[var(--severity-high)]/15 text-[var(--severity-high)] border-[var(--severity-high)]/40",
  medium: "bg-[var(--severity-medium)]/15 text-[var(--severity-medium)] border-[var(--severity-medium)]/40",
  low: "bg-[var(--severity-low)]/15 text-[var(--severity-low)] border-[var(--severity-low)]/40",
};

const statusMap: Record<Status, string> = {
  open: "bg-[var(--status-open)]/15 text-[var(--status-open)] border-[var(--status-open)]/40",
  in_progress: "bg-[var(--status-progress)]/15 text-[var(--status-progress)] border-[var(--status-progress)]/40",
  resolved: "bg-[var(--status-resolved)]/15 text-[var(--status-resolved)] border-[var(--status-resolved)]/40",
  closed: "bg-[var(--status-closed)]/15 text-[var(--status-closed)] border-[var(--status-closed)]/40",
};

const base = "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium uppercase tracking-wide";

export function SeverityBadge({ value }: { value: Severity }) {
  return <span className={cn(base, sevMap[value])}>{value}</span>;
}

export function StatusBadge({ value }: { value: Status }) {
  return <span className={cn(base, statusMap[value])}>{value.replace("_", " ")}</span>;
}

export function PriorityBadge({ value }: { value: Priority }) {
  return (
    <span className={cn(base, "bg-muted text-foreground border-border")}>
      {value.toUpperCase()}
    </span>
  );
}