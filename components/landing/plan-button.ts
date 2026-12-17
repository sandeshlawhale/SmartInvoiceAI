import { cn } from "@/lib/utils";

/** The button look shared by the plan columns: a solid one for the plan we suggest, outlined for the rest */
export function planButton(primary: boolean) {
  return cn(
    "inline-flex h-11 w-full items-center justify-center rounded-lg px-4 text-[14px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
    primary
      ? "bg-primary text-primary-foreground hover:bg-primary-hover"
      : "border border-input bg-card text-foreground hover:bg-muted"
  );
}
