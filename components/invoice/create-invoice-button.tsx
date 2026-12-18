import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CreateInvoiceButton() {
  return (
    <Button asChild className="max-sm:w-11 max-sm:px-0">
      <Link href="/invoice/generator" aria-label="Create invoice">
        <Plus className="h-4 w-4" />
        <span className="max-sm:hidden">Create invoice</span>
      </Link>
    </Button>
  );
}
