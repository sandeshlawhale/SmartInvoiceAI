import { cn } from "@/lib/utils";

interface PreviewDeskProps {
  /** Right side of the title bar, e.g. the print and download buttons */
  aside?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/** Grey surface the white invoice sheet lies on. */
export function PreviewDesk({ aside, className, children }: PreviewDeskProps) {
  return (
    <section
      aria-label="Invoice preview"
      className={cn("min-w-0 rounded-xl border bg-desk p-4 sm:p-5", className)}
    >
      <div className="mb-3 flex min-h-9 items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold tracking-tight">Preview</h2>
        {aside}
      </div>
      <div className="flex items-start justify-center overflow-x-auto">{children}</div>
    </section>
  );
}
