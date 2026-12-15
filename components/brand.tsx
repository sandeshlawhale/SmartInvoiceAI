import Link from "next/link";
import { Receipt } from "lucide-react";
import { cn } from "@/lib/utils";

/** Logo mark and product name, linking to the home page. */
export function Brand({ name = "Smart Invoice AI", className }: { name?: string; className?: string }) {
  return (
    <Link
      href="/"
      className={cn(
        "flex items-center gap-2.5 whitespace-nowrap text-[15px] font-semibold tracking-tight",
        className
      )}
    >
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[7px] bg-primary text-primary-foreground">
        <Receipt className="h-4 w-4" />
      </span>
      {name}
    </Link>
  );
}
