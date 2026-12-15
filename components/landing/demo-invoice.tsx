import { InvoicePreview } from "@/components/invoice-preview";
import { FitSheet } from "@/components/invoice/fit-sheet";
import { cn } from "@/lib/utils";

/** A sample invoice, drawn by the same component that makes the real ones. */
export function DemoInvoice({ className }: { className?: string }) {
  return (
    <div role="img" aria-label="Sample invoice made with Smart Invoice AI" className={cn("w-full", className)}>
      <div aria-hidden="true">
        <FitSheet>
          <InvoicePreview
            invoiceNumber="INV/26-27/001"
            invoiceDate="2026-12-15"
            dueDate="2026-12-30"
            seller={{
              businessName: "Orange City Apparel",
              address: "14 Sitabuldi Main Road",
              city: "Nagpur",
              state: "Maharashtra",
              pincode: "440012",
              gstin: "27ABCDE1234F1Z5",
            }}
            buyer={{
              name: "Rohan Gupta",
              address: "22 Civil Lines",
              city: "Nagpur",
              state: "Maharashtra",
              pincode: "440001",
            }}
            items={[{ name: "Jeans", quantity: 2, unit: "pcs", price: 1500, gst: 5, total: 3150, hsnCode: "6203" }]}
            subtotal={3000}
            totalGst={150}
            grandTotal={3150}
            taxType="intra"
            placeOfSupply="27"
            showActions={false}
          />
        </FitSheet>
      </div>
    </div>
  );
}
