import { cn } from "@/lib/utils";

/** Page width and side padding shared by every landing section. */
export const container = "mx-auto w-full max-w-[1200px] px-5 sm:px-8";

interface SectionProps {
  id?: string;
  className?: string;
  /** Names the section for screen readers when it has no heading of its own */
  label?: string;
  children: React.ReactNode;
}

export function Section({ id, className, label, children }: SectionProps) {
  return (
    <section id={id} aria-label={label} className={cn("py-14 md:py-20", className)}>
      <div className={container}>{children}</div>
    </section>
  );
}

/** A small label in the type of printed forms, named after a part of an invoice. */
export function FormLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        "flex items-center gap-2.5 font-ledger text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground",
        className
      )}
    >
      <span aria-hidden="true" className="h-px w-6 bg-current opacity-60" />
      {children}
    </p>
  );
}

interface SectionHeadingProps {
  label: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  className?: string;
}

export function SectionHeading({ label, title, intro, className }: SectionHeadingProps) {
  return (
    <div className={cn("max-w-3xl", className)}>
      <FormLabel>{label}</FormLabel>
      <h2 className="mt-5 font-display text-[34px] font-bold leading-[1.04] tracking-[-0.035em] md:text-[52px]">
        {title}
      </h2>
      {intro && (
        <p className="mt-5 max-w-[58ch] text-[17px] leading-relaxed text-muted-foreground">{intro}</p>
      )}
    </div>
  );
}
