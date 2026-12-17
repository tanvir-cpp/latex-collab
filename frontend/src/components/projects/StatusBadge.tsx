import type { ProjectStatus } from "@/types";

const statuses: Record<ProjectStatus, { label: string; className: string }> = {
  draft: { label: "Draft", className: "bg-canvas text-muted" },
  submitted: {
    label: "Waiting for review",
    className: "bg-accent-soft text-accent-strong",
  },
  changes_requested: {
    label: "Changes requested",
    className: "bg-warning-soft text-warning",
  },
  approved: { label: "Approved", className: "bg-success-soft text-success" },
};

export function StatusBadge({ status }: { status: ProjectStatus }) {
  const { label, className } = statuses[status];
  return (
    <span
      className={`inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs font-medium whitespace-nowrap ${className}`}
    >
      {label}
    </span>
  );
}
