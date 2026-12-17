export type SaveState = "connecting" | "saving" | "saved" | "offline";

const labels: Record<SaveState, string> = {
  connecting: "Connecting…",
  saving: "Saving…",
  saved: "All changes saved",
  offline: "Offline. Your edits are kept and will sync when you reconnect",
};

export function SaveStatus({ state }: { state: SaveState }) {
  return (
    <span
      role="status"
      className={`truncate text-xs ${state === "offline" ? "font-medium text-warning" : "text-muted"}`}
    >
      {labels[state]}
    </span>
  );
}
