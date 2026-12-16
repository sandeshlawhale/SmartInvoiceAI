"use client";

import { useEffect, useRef, useState } from "react";
import { DEFAULT_DESIGN, SHEET_WIDTH_MM, type InvoiceDesign } from "@/lib/invoice-design";

interface FitSheetProps {
  paper?: InvoiceDesign["paperSize"];
  children: React.ReactNode;
}

/**
 * Shrinks an invoice sheet to the space available, like a page in a PDF
 * viewer, so small screens show the same layout as the PDF.
 */
export function FitSheet({ paper = DEFAULT_DESIGN.paperSize, children }: FitSheetProps) {
  const width = SHEET_WIDTH_MM[paper];
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) =>
      setScale(Math.min(1, entry.contentRect.width / ((width * 96) / 25.4)))
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [width]);

  // Until it is measured, the sheet only holds its place
  return (
    <div
      ref={ref}
      className={`relative aspect-[148/210] w-full ${scale ? "" : "overflow-hidden"}`}
      style={{ maxWidth: `${width}mm` }}
    >
      <div className={scale ? "" : "invisible absolute"} style={{ zoom: scale || undefined }}>
        {children}
      </div>
    </div>
  );
}
