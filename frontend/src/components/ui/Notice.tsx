import type { ReactNode } from "react";

const tones = {
  error: "bg-danger-soft text-danger",
  warning: "bg-warning-soft text-warning",
  success: "bg-success-soft text-success",
  info: "bg-accent-soft text-accent-strong",
};

interface NoticeProps {
  tone?: keyof typeof tones;
  children: ReactNode;
}

export function Notice({ tone = "error", children }: NoticeProps) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-md px-3 py-2 text-sm ${tones[tone]}`}
    >
      {children}
    </div>
  );
}
