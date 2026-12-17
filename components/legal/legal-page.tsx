import Link from "next/link";
import { MarketingShell } from "@/components/landing/shell";
import { FormLabel, container } from "@/components/landing/section";
import { LEGAL_LINKS, TERMS_UPDATED } from "@/constants/legal";
import { cn } from "@/lib/utils";

/**
 * The frame of a policy page: a title, a short "in short" box that says the
 * whole page in a few lines, then numbered sections in plain words.
 */
export function LegalPage({
  label,
  title,
  path,
  summary,
  children,
}: {
  label: string;
  title: string;
  path: string;
  summary?: React.ReactNode[];
  children: React.ReactNode;
}) {
  return (
    <MarketingShell>
      <div className={cn(container, "pb-20 pt-14 md:pt-20")}>
        <div className="mx-auto max-w-[720px]">
          <FormLabel>{label}</FormLabel>
          <h1 className="mt-6 font-display text-[40px] font-extrabold leading-[1.02] tracking-[-0.04em] sm:text-[52px]">
            {title}
          </h1>
          <p className="mt-4 text-sm text-muted-foreground">Last updated {TERMS_UPDATED}</p>

          <nav aria-label="Policies" className="mt-6 flex flex-wrap gap-2">
            {LEGAL_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={link.href === path ? "page" : undefined}
                className={cn(
                  "rounded-full border px-3 py-1 text-sm transition-colors",
                  link.href === path ? "border-primary bg-primary/10 font-medium" : "hover:bg-muted"
                )}
              >
                {link.name}
              </Link>
            ))}
          </nav>

          {summary && (
            <section aria-label="In short" className="mt-10 rounded-2xl border bg-canvas p-6 dark:bg-card">
              <h2 className="font-ledger text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                In short
              </h2>
              <ul className="mt-4 space-y-2.5 text-[16px] leading-relaxed [&_a]:text-link [&_a]:underline-offset-4 hover:[&_a]:underline">
                {summary.map((point, i) => (
                  <li key={i} className="flex gap-3">
                    <span aria-hidden="true" className="mt-[11px] h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="mt-12 space-y-10 text-[16px] leading-relaxed text-foreground/90">{children}</div>
        </div>
      </div>
    </MarketingShell>
  );
}

/** One numbered part of a policy */
export function Clause({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`clause-${n}`} className="space-y-3">
      <h2 id={`clause-${n}`} className="flex gap-3 text-xl font-semibold tracking-tight">
        <span className="font-ledger text-[15px] font-normal leading-7 text-muted-foreground">
          {String(n).padStart(2, "0")}
        </span>
        {title}
      </h2>
      <div className="space-y-3 pl-9 [&_a]:text-link [&_a]:underline-offset-4 hover:[&_a]:underline [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}
