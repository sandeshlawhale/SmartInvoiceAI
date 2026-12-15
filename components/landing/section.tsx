import { cn } from "@/lib/utils";

interface SectionProps {
  id?: string;
  title?: string;
  subtitle?: string;
  /** Light grey background, to set neighbouring sections apart */
  tinted?: boolean;
  children?: React.ReactNode;
}

export function Section({ id, title, subtitle, tinted, children }: SectionProps) {
  return (
    <section id={id} className={cn("py-14 md:py-20", tinted && "bg-canvas dark:bg-card")}>
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {title && (
          <div className="mb-9 max-w-2xl">
            <h2 className="text-[26px] font-bold leading-tight tracking-tight md:text-4xl">{title}</h2>
            {subtitle && <p className="mt-2.5 text-muted-foreground">{subtitle}</p>}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}

/** Blue closing panel with one button. */
export function CallToAction({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[20px] bg-blue-700 px-6 py-9 text-white md:p-14">
      <h2 className="max-w-2xl text-[26px] font-bold leading-tight tracking-tight md:text-4xl">
        {title}
      </h2>
      <p className="mt-3.5 max-w-xl text-[17px] text-blue-100">{text}</p>
      <div className="mt-6">{children}</div>
    </div>
  );
}

export const ctaButton = "bg-white text-blue-700 hover:bg-blue-50 focus-visible:ring-white focus-visible:ring-offset-blue-700";
