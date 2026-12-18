import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TableCell, TableRow } from "@/components/ui/table";

/** Main button of a page. Shrinks to its icon on phones. */
export function PageAction({
  label,
  icon: Icon = Plus,
  onClick,
  variant,
  disabled,
}: {
  label: string;
  icon?: React.ElementType;
  onClick: () => void;
  variant?: "outline";
  disabled?: boolean;
}) {
  return (
    <Button
      onClick={onClick}
      variant={variant}
      disabled={disabled}
      aria-label={label}
      className="max-sm:w-11 max-sm:px-0"
    >
      <Icon className="h-4 w-4" />
      <span className="max-sm:hidden">{label}</span>
    </Button>
  );
}

/** Card with a title, something on the right such as a count, and a table. */
export function ListCard({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-5 pb-1 pt-4">
        <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
        {aside && <div className="text-[13px] text-muted-foreground">{aside}</div>}
      </div>
      {children}
    </Card>
  );
}

/** "21-40 of 53" with buttons to change the page. Hidden when everything fits on one page. */
export function Pagination({
  label,
  page,
  pageSize,
  total,
  totalPages,
  loading,
  setPage,
}: {
  label: string;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  loading: boolean;
  setPage: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  const first = (page - 1) * pageSize + 1;

  return (
    <nav
      aria-label={label}
      className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3 text-[13px] text-muted-foreground"
    >
      <p className="tabular-nums">
        {first}-{Math.min(first + pageSize - 1, total)} of {total}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          aria-label="Previous page"
          disabled={loading || page <= 1}
          onClick={() => setPage(page - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
          <span className="max-sm:hidden">Previous</span>
        </Button>
        <span aria-live="polite" className="whitespace-nowrap tabular-nums">
          Page {page} of {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          aria-label="Next page"
          disabled={loading || page >= totalPages}
          onClick={() => setPage(page + 1)}
        >
          <span className="max-sm:hidden">Next</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </nav>
  );
}

export function EmptyRow({
  colSpan,
  title,
  children,
}: {
  colSpan: number;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={colSpan} className="px-5 py-12 text-center">
        <p className="font-semibold">{title}</p>
        {children && <p className="mt-1 text-muted-foreground">{children}</p>}
      </TableCell>
    </TableRow>
  );
}

export function ListSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <Card className="space-y-4 p-5">
        <Skeleton className="h-5 w-32" />
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </Card>
    </div>
  );
}
