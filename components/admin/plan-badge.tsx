import { cn } from "@/lib/utils";

export function PlanBadge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "info" | "neutral";
}) {
  return (
    <span
      className={cn(
        "whitespace-nowrap rounded-full px-2 text-[11px] font-medium leading-[18px]",
        tone === "info" ? "bg-info-bg text-info" : "bg-neu-bg text-neu"
      )}
    >
      {children}
    </span>
  );
}
