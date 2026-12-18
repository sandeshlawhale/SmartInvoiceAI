import { cn } from "@/lib/utils";

/** Same colours as the status badges in the app, so a colour keeps one meaning */
const TONES = {
  draft: "text-neu",
  sent: "text-info",
  partial: "text-info",
  paid: "text-ok",
  overdue: "text-bad",
} as const;

/** Paper stays light in dark mode, so stamps on it keep their light-mode ink */
const PAPER_TONES = {
  draft: "text-slate-600",
  sent: "text-blue-700",
  partial: "text-blue-700",
  paid: "text-green-700",
  overdue: "text-red-700",
} as const;

export type StampTone = keyof typeof TONES;

interface StampProps {
  tone: StampTone;
  children: React.ReactNode;
  /** Degrees; rubber stamps are never quite straight */
  tilt?: number;
  /** Lands with a thump; skipped when people ask for reduced motion */
  animate?: boolean;
  /** Stamped on an invoice sheet rather than on the page */
  onPaper?: boolean;
  className?: string;
}

/** A rubber stamp with a double rim, inked in the status colour. */
export function Stamp({ tone, children, tilt = -8, animate, onPaper, className }: StampProps) {
  return (
    <span
      style={{ "--stamp-tilt": `${tilt}deg`, transform: `rotate(${tilt}deg)` } as React.CSSProperties}
      className={cn(
        "stamp-ink inline-flex select-none items-center whitespace-nowrap rounded-lg border-[3px] border-current px-4 py-1.5 font-ledger text-sm font-semibold uppercase tracking-[0.18em] outline outline-[1.5px] outline-offset-[-8px] outline-current",
        onPaper ? PAPER_TONES[tone] : TONES[tone],
        animate && "motion-safe:animate-[stamp-in_420ms_cubic-bezier(0.2,0.9,0.3,1.2)_both]",
        className
      )}
    >
      {children}
    </span>
  );
}
