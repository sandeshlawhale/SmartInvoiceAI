"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

// Height to width. Sheets longer than about 1.35 pages would get too small to
// read, so they show one page at a time and scroll.
const PAGE_RATIO = Math.SQRT2;
const LONGEST_RATIO = 1.9;

interface WholeSheetProps {
  /** Name for screen readers */
  label?: string;
  /** Must set the height, except on windows narrower than stackBelow */
  className?: string;
  /** The largest part of the available width it may take, from 0 to 1 */
  maxShare?: number;
  /** On windows narrower than this, the sheet fills the width instead */
  stackBelow?: number;
  children: React.ReactNode;
}

/**
 * Shows a whole invoice sheet without scrolling. It fills the height it is
 * given and is only as wide as the sheet then needs. The available width is
 * that of the closest element with data-sheet-space, or else of the parent.
 */
export function WholeSheet({
  label,
  className,
  maxShare = 1,
  stackBelow = 0,
  children,
}: WholeSheetProps) {
  const areaRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 0, width: 0, height: 0, shown: 0 });

  // Measured before the first paint, so the page does not jump
  useLayoutEffect(() => {
    const area = areaRef.current;
    const space = area?.closest("[data-sheet-space]") || area?.parentElement;
    const sheet = sheetRef.current;
    if (!area || !space || !sheet) return;
    const measure = () => {
      const { offsetWidth: width, offsetHeight: height } = sheet;
      if (!width || !height) return;
      const stacked = window.innerWidth < stackBelow;
      const shown = stacked || height <= width * LONGEST_RATIO ? height : width * PAGE_RATIO;
      const scale = stacked
        ? Math.min(1, space.clientWidth / width)
        : Math.min(area.clientHeight / shown, (space.clientWidth * maxShare) / width);
      if (scale > 0) setFit({ scale, width, height, shown });
    };
    measure();
    // The sheet grows with its content, so it is watched as well
    const observer = new ResizeObserver(measure);
    [area, space, sheet].forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [maxShare, stackBelow]);

  const isLong = fit.height > fit.shown;

  return (
    <div
      ref={areaRef}
      role={label && "region"}
      aria-label={label}
      className={cn("shrink-0", className)}
      style={{ width: fit.width * fit.scale }}
    >
      <div
        tabIndex={isLong ? 0 : undefined}
        className={cn(
          "rounded-sm shadow-md ring-1 ring-border",
          isLong ? "overflow-y-auto overflow-x-hidden [scrollbar-width:thin]" : "overflow-hidden"
        )}
        style={{ height: fit.shown * fit.scale }}
      >
        <div className="relative overflow-hidden" style={{ height: fit.height * fit.scale }}>
          <div
            ref={sheetRef}
            className={cn("absolute left-0 top-0 w-max origin-top-left", !fit.scale && "invisible")}
            style={{ transform: `scale(${fit.scale || 1})` }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
