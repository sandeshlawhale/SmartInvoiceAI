"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SlipRow {
  /** The box's name in the app's form */
  field: string;
  value: string;
  /** Shown under the value, e.g. "your full email address" */
  note?: string;
  /** A value to copy, when it is a fixed setting */
  copy?: boolean;
}

function CopyButton({ value, field }: { value: string; field: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        } catch {
          // Clipboard blocked: the value is still there to select
        }
      }}
      aria-label={copied ? `${field} copied` : `Copy ${field}`}
      className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {copied ? <Check className="h-4 w-4 text-ok" /> : <Copy className="h-4 w-4" />}
    </button>
  );
}

/**
 * A provider's settings, laid out like the boxes of the app's form, in the
 * type of a printed slip: copy them box by box.
 */
export function SettingsSlip({ title, rows }: { title: string; rows: SlipRow[] }) {
  return (
    <figure className="overflow-hidden rounded-2xl border bg-card shadow-[0_1px_0_hsl(var(--border))]">
      <figcaption className="flex items-center justify-between gap-3 border-b border-dashed bg-canvas px-5 py-3 dark:bg-muted/40">
        <span className="font-ledger text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          In the app, enter
        </span>
        <span className="font-ledger text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{title}</span>
      </figcaption>
      <dl className="divide-y divide-dashed">
        {rows.map((row) => (
          <div key={row.field} className="grid grid-cols-1 gap-1 px-5 py-3 sm:grid-cols-[170px_1fr] sm:items-center sm:gap-4">
            <dt className="text-[13px] text-muted-foreground">{row.field}</dt>
            <dd className="flex min-w-0 items-center justify-between gap-2">
              <span className="min-w-0">
                <span className={cn("block break-words text-[15px]", row.copy ? "font-ledger font-medium" : "font-medium")}>
                  {row.value}
                </span>
                {row.note && <span className="mt-0.5 block text-[13px] text-muted-foreground">{row.note}</span>}
              </span>
              {row.copy && <CopyButton value={row.value} field={row.field} />}
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}
