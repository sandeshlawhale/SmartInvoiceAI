"use client";

import { useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { Section, SectionHeading } from "@/components/landing/section";
import { Shot } from "@/components/landing/shot";
import { cn } from "@/lib/utils";

/** Points of interest on the dashboard screenshot, as a share of its width and height */
const NOTES = [
  { x: 56.6, y: 12.7, title: "Total received", text: "Counted from the payments you record, not from what you billed." },
  { x: 58.9, y: 26.6, title: "Monthly sales", text: "The last six months, so a slow month stands out." },
  { x: 86.8, y: 25.7, title: "GST summary", text: "Sales and GST for the financial year, with the average rate." },
  { x: 91.2, y: 90.2, title: "Every status", text: "Draft, sent, partly paid, paid or overdue, on every invoice." },
  { x: 76.6, y: 3.8, title: "Export PDF", text: "The whole dashboard as one PDF, ready for your accountant." },
];

export function Proof() {
  const [active, setActive] = useState<number | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  // The screen tips up to face you as it scrolls in
  const { scrollYProgress } = useScroll({ target: frameRef, offset: ["start end", "start 0.35"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [16, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.94, 1]);

  return (
    <Section id="proof" className="overflow-hidden">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-end">
        <SectionHeading
          label="Statement of account"
          title={
            <>
              This is the app.
              <br />
              Not a mockup.
            </>
          }
        />
        <p className="max-w-[46ch] text-[17px] leading-relaxed text-muted-foreground lg:pb-2">
          A screenshot of Smart Invoice AI holding six months of a design studio’s invoices. Switch the theme
          at the top of the page: the app has a dark side too.
        </p>
      </div>

      <div className="mt-10 md:mt-12 [perspective:2000px]">
        <motion.div
          ref={frameRef}
          style={reduced ? undefined : { rotateX, scale, transformOrigin: "50% 100%" }}
          className="relative rounded-[22px] border bg-card p-2 shadow-[0_40px_100px_-40px_rgb(15_23_42/0.45)] dark:shadow-[0_40px_120px_-40px_hsl(217_91%_50%/0.35)] sm:p-2.5"
        >
          <div className="relative overflow-hidden rounded-[14px] border">
            <Shot
              name="dashboard"
              alt="The Smart Invoice AI dashboard: 29 invoices, ₹9,65,358 received, a six-month sales chart, the GST summary for 26-27 and the latest invoices with their status."
              sizes="(min-width: 1200px) 1140px, 100vw"
              className="h-auto w-full"
            />
            {NOTES.map((note, i) => (
              <span
                key={note.title}
                aria-hidden="true"
                style={{ left: `${note.x}%`, top: `${note.y}%` }}
                className={cn(
                  "absolute grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-primary font-ledger text-[11px] font-semibold text-primary-foreground ring-4 ring-primary/25 transition-transform duration-300 sm:h-7 sm:w-7 sm:text-xs",
                  active === i && "scale-125 ring-8"
                )}
              >
                {i + 1}
              </span>
            ))}
          </div>
        </motion.div>
      </div>

      <ol className="mt-10 grid gap-x-6 gap-y-6 sm:grid-cols-2 lg:grid-cols-5">
        {NOTES.map((note, i) => (
          <li
            key={note.title}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            className="border-t pt-4"
          >
            <p className="flex items-center gap-2.5 font-medium">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary/10 font-ledger text-[11px] font-semibold text-link">
                {i + 1}
              </span>
              {note.title}
            </p>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{note.text}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
