"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FormLabel, Section } from "@/components/landing/section";
import { StartButton } from "@/components/landing/start-button";
import { cn } from "@/lib/utils";

/** The signature block at the foot of every invoice, signed by the reader. */
export function Closing() {
  const signatureRef = useRef<HTMLDivElement>(null);
  const [signed, setSigned] = useState(false);

  // The pen moves once the block is on screen. The wrapper is watched, not the
  // signature: Chrome counts a target's own clip-path, so the hidden signature never intersects.
  useEffect(() => {
    const node = signatureRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setSigned(true);
        observer.disconnect();
      }
    }, { threshold: 0.5 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <Section label="Get started" className="pb-16 md:pb-24">
      <div className="relative overflow-hidden rounded-[28px] bg-primary px-6 py-12 text-primary-foreground sm:px-12 md:py-16 dark:bg-[hsl(222_47%_11%)] dark:text-foreground dark:ring-1 dark:ring-border">
        <div aria-hidden="true" className="ledger-ruling absolute inset-0 opacity-50 [--foreground:0_0%_100%]" />
        <div className="relative grid items-end gap-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
          <div>
            <FormLabel className="text-primary-foreground/75 dark:text-muted-foreground">Authorised signatory</FormLabel>
            <h2 className="mt-5 max-w-[16ch] font-display text-[40px] font-extrabold leading-[0.98] tracking-[-0.04em] md:text-[64px]">
              Your next invoice is one sentence away.
            </h2>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <StartButton className="bg-white text-blue-700 shadow-none hover:bg-blue-50 focus-visible:ring-white dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary-hover" />
              <Link
                href="/login"
                className="inline-flex h-12 items-center rounded-xl px-4 text-[15px] font-medium text-primary-foreground/90 transition-colors hover:bg-white/10 dark:text-foreground dark:hover:bg-muted"
              >
                I have an account
              </Link>
            </div>
          </div>

          <div ref={signatureRef} aria-hidden="true" className="max-w-sm lg:ml-auto lg:w-full">
            <p className="text-right text-[15px] text-primary-foreground/80 dark:text-muted-foreground">For Your Business</p>
            <p
              className={cn(
                "mt-2 h-[92px] text-right font-sign text-[76px] leading-none",
                signed ? "motion-safe:animate-[write-in_1.6s_cubic-bezier(0.6,0,0.3,1)_both]" : "motion-safe:[clip-path:inset(0_100%_0_0)]"
              )}
            >
              You
            </p>
            <div className="border-t border-current opacity-50" />
            <p className="mt-2 text-right text-[15px] text-primary-foreground/80 dark:text-muted-foreground">Authorised Signatory</p>
          </div>
        </div>
      </div>
    </Section>
  );
}
