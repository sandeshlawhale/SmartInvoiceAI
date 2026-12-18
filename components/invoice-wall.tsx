import { DEFAULT_DESIGN, INK, brandColors } from "@/lib/invoice-design";
import { cn, formatCurrency } from "@/lib/utils";

interface Sample {
  seller: string;
  buyer: string;
  number: string;
  date: string;
  template: "classic" | "modern";
  gst: number;
  /** Name, quantity, price */
  items: [string, number, number][];
}

const SAMPLES: Sample[] = [
  { seller: "Orange City Apparel", buyer: "Rohan Gupta", number: "INV/26-27/001", date: "15 Dec 2026", template: "classic", gst: 5, items: [["Jeans", 2, 1500], ["Cotton shirt", 3, 900]] },
  { seller: "Kaveri Interiors", buyer: "Meera Nair", number: "KI-0482", date: "02 Dec 2026", template: "modern", gst: 18, items: [["Oak study table", 1, 18500], ["Desk lamp", 2, 1450], ["Wall shelf", 3, 2200], ["Installation", 1, 1500]] },
  { seller: "Studio Banyan", buyer: "Harbour Cafe", number: "SB-117", date: "28 Nov 2026", template: "classic", gst: 18, items: [["Logo design", 1, 24000], ["Menu layout", 1, 8500], ["Signage artwork", 2, 6000]] },
  { seller: "Pixelwise Labs", buyer: "Asha Textiles", number: "PXL/2026/39", date: "11 Dec 2026", template: "modern", gst: 18, items: [["Website build", 1, 65000], ["Hosting, 1 year", 1, 7200]] },
  { seller: "Green Basket Foods", buyer: "Hotel Sahyadri", number: "GB-2071", date: "09 Dec 2026", template: "classic", gst: 5, items: [["Basmati rice, 25 kg", 4, 2400], ["Toor dal, 10 kg", 3, 1650], ["Sunflower oil, 15 L", 2, 2150], ["Jaggery, 5 kg", 6, 380], ["Turmeric, 1 kg", 5, 260]] },
  { seller: "Monsoon Travels", buyer: "Vikram Shah", number: "MT-0093", date: "21 Nov 2026", template: "modern", gst: 5, items: [["Airport transfer", 2, 1800], ["Goa tour, 3 days", 4, 7500], ["Travel insurance", 4, 450]] },
  { seller: "Dev & Co. Legal", buyer: "Nimbus Retail", number: "DC/441", date: "05 Dec 2026", template: "classic", gst: 18, items: [["Contract review", 3, 5500], ["Filing fee", 1, 2000]] },
  { seller: "Clay Street Pottery", buyer: "Isha Kulkarni", number: "CSP-256", date: "13 Dec 2026", template: "classic", gst: 12, items: [["Dinner plate", 6, 650], ["Serving bowl", 2, 1100], ["Coffee mug", 6, 420], ["Gift wrap", 1, 200]] },
  { seller: "Voltline Electric", buyer: "Sunrise Apartments", number: "VE-1308", date: "30 Nov 2026", template: "modern", gst: 18, items: [["LED panel", 24, 780], ["Copper wire, 90 m", 5, 2350], ["Switchboard", 8, 540], ["Labour, per day", 3, 2800]] },
];

// Seven columns, each in its own order and shifted up by its own share of a
// set (`start`), so that the rows don't line up.
const COLUMNS = [
  { order: [3, 7, 0, 5, 2, 8, 4], start: 0.35 },
  { order: [6, 1, 4, 8, 3, 0, 7], start: 0.7 },
  { order: [2, 5, 8, 0, 7, 1, 3], start: 0.12 },
  { order: [0, 4, 6, 1, 5, 3, 8], start: 0.2 },
  { order: [7, 3, 2, 4, 0, 6, 1], start: 0.86 },
  { order: [5, 8, 1, 7, 6, 4, 2], start: 0.45 },
  { order: [4, 0, 3, 2, 1, 5, 6], start: 0.6 },
];

// Every invoice wears the app's own invoice color
const brand = brandColors(DEFAULT_DESIGN.primaryColor);

function MiniInvoice({ sample }: { sample: Sample }) {
  const isModern = sample.template === "modern";
  const subtotal = sample.items.reduce((sum, [, quantity, price]) => sum + quantity * price, 0);
  const tax = (subtotal * sample.gst) / 100;
  const money = (amount: number) => formatCurrency(amount, "INR", 0);

  return (
    <div className="mb-2 overflow-hidden rounded-md bg-white text-[9px] leading-[1.45] text-gray-600 shadow-[0_4px_12px_-4px_rgb(2_6_23/0.25)]">
      <div
        className={cn("flex items-start justify-between gap-2 px-4 pt-4", isModern && "pb-3")}
        style={isModern ? { backgroundColor: brand.fill, color: brand.onFill } : undefined}
      >
        <p className="text-[11px] font-semibold leading-tight" style={isModern ? undefined : { color: INK }}>
          {sample.seller}
        </p>
        <div className="shrink-0 text-right">
          <p className="text-[13px] font-semibold leading-tight" style={isModern ? undefined : { color: brand.text }}>
            Invoice
          </p>
          <p>{sample.number}</p>
        </div>
      </div>

      <div className="px-4 pb-4 pt-3">
        <div className="flex justify-between">
          <div>
            <p>Bill to</p>
            <p className="font-medium text-gray-900">{sample.buyer}</p>
          </div>
          <div className="text-right">
            <p>Date</p>
            <p className="font-medium text-gray-900">{sample.date}</p>
          </div>
        </div>

        <div
          className={cn("mt-3 flex justify-between py-1 font-medium text-gray-900", isModern && "rounded-sm px-1.5")}
          style={
            isModern
              ? { backgroundColor: brand.tint }
              : { borderBottom: `1px solid ${brand.fill}` }
          }
        >
          <span>Item</span>
          <span>Amount</span>
        </div>
        {sample.items.map(([name, quantity, price]) => (
          <div
            key={name}
            className={cn("flex justify-between border-b border-gray-200 py-1", isModern && "px-1.5")}
          >
            <span>
              <span className="text-gray-900">{name}</span> × {quantity}
            </span>
            <span className="tabular-nums text-gray-900">{money(quantity * price)}</span>
          </div>
        ))}

        <div className="ml-auto mt-2.5 w-3/5 space-y-0.5 tabular-nums">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{money(subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>GST ({sample.gst}%)</span>
            <span>{money(tax)}</span>
          </div>
          <div className="flex justify-between pt-1 text-[12px] font-semibold" style={{ color: brand.text }}>
            <span>Total</span>
            <span>{money(subtotal + tax)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * A tilted wall of sample invoices that runs from the bottom left to the top
 * right. Fills its parent.
 */
export function InvoiceWall({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative h-full w-full select-none overflow-hidden bg-primary/20 [perspective:1600px]",
        className
      )}
    >
      {/* Turned clockwise, so "up" along a column points to the top right */}
      <div className="absolute left-1/2 top-1/2 flex h-[2000px] w-[1840px] gap-2 [transform:translate(-50%,-50%)_rotateX(24deg)_rotateY(-5deg)_rotateZ(22deg)] min-[1800px]:[transform:translate(-50%,-50%)_scale(1.55)_rotateX(24deg)_rotateY(-5deg)_rotateZ(22deg)]">
        {COLUMNS.map(({ order, start }, column) => (
          <div
            key={column}
            className="h-max flex-1"
            style={{ transform: `translateY(${-50 * start}%)` }}
          >
            {/* Two sets, so the shifted columns still reach the bottom */}
            {[...order, ...order].map((index, i) => (
              <MiniInvoice key={i} sample={SAMPLES[index]} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
