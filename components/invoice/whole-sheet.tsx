"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface WholeSheetProps {
  /** Name for screen readers */
  label?: string;
  /** Must set the height */
  className?: string;
  /** The largest part of the parent's width it may take, from 0 to 1 */
  maxShare?: number;
  children: React.ReactNode;
}

/**
 * Shows a whole invoice sheet without scrolling. It fills the height it is
 * given and is only as wide as the sheet then needs.
 */
export function WholeSheet({ label, className, maxShare = 1, children }: WholeSheetProps) {
  const areaRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 0, width: 0, height: 0 });

  // Measured before the first paint, so the page does not jump
  useLayoutEffect(() => {
    const area = areaRef.current;
    const parent = area?.parentElement;
    const sheet = sheetRef.current;
    if (!area || !parent || !sheet) return;
    // The sheet grows with its content, so it is watched as well
    const measure = () => {
      const { offsetWidth: width, offsetHeight: height } = sheet;
      if (!width || !height || !area.clientHeight) return;
      const scale = Math.min(area.clientHeight / height, (parent.clientWidth * maxShare) / width);
      setFit({ scale, width, height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    [area, parent, sheet].forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [maxShare]);

  return (
    <div
      ref={areaRef}
      role={label && "region"}
      aria-label={label}
      className={cn("shrink-0", className)}
      style={{ width: fit.width * fit.scale }}
    >
      <div
        className="relative overflow-hidden rounded-sm shadow-md ring-1 ring-border"
        style={{ height: fit.height * fit.scale }}
      >
        <div
          ref={sheetRef}
          className={cn("absolute left-0 top-0 w-max origin-top-left", !fit.scale && "invisible")}
          style={{ transform: `scale(${fit.scale || 1})` }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
