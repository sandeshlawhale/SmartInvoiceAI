"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { FINAL_CTA_CONTENT } from "@/constants/finalCta";
import { Button } from "@/components/ui/button";
import { CallToAction, ctaButton } from "@/components/landing/section";

export function FinalCTA() {
  const { data: session } = useSession();

  return (
    <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 md:pb-20">
      <CallToAction title={FINAL_CTA_CONTENT.heading} text={FINAL_CTA_CONTENT.subheading}>
        <Button size="lg" className={ctaButton} asChild>
          <Link href={session ? "/dashboard" : "/login"}>{FINAL_CTA_CONTENT.buttonText}</Link>
        </Button>
      </CallToAction>
    </section>
  );
}
