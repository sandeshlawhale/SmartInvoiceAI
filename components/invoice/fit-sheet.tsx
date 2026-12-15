"use client";

import { useEffect, useRef, useState } from "react";

const SHEET_WIDTH = (148 * 96) / 25.4; // A5 width (148mm) in CSS pixels

/**
 * Shrinks an invoice sheet to the space available, like a page in a PDF
 * viewer, so small screens show the same layout as the PDF.
 */
export function FitSheet({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) =>
      setScale(Math.min(1, entry.contentRect.width / SHEET_WIDTH))
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  // Until it is measured, the sheet only holds its place
  return (
    <div
      ref={ref}
      className={`relative aspect-[148/210] w-full max-w-[148mm] ${scale ? "" : "overflow-hidden"}`}
    >
      <div className={scale ? "" : "invisible absolute"} style={{ zoom: scale || undefined }}>
        {children}
      </div>
    </div>
  );
}
