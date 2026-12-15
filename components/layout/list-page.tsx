import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TableCell, TableRow } from "@/components/ui/table";

/** The line under the page title. */
export function PageIntro({ children }: { children: React.ReactNode }) {
  return <p className="mb-5 text-sm text-muted-foreground">{children}</p>;
}

/** Main button of a page. Shrinks to its icon on phones. */
export function PageAction({
  label,
  icon: Icon = Plus,
  onClick,
}: {
  label: string;
  icon?: React.ElementType;
  onClick: () => void;
}) {
  return (
    <Button onClick={onClick} aria-label={label} className="max-sm:w-11 max-sm:px-0">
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
      <Skeleton className="mb-5 h-5 w-56" />
      <Card className="space-y-4 p-5">
        <Skeleton className="h-5 w-32" />
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </Card>
    </div>
  );
}
