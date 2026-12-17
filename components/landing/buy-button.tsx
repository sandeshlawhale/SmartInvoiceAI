"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { planButton } from "@/components/landing/plan-button";

/** Free: sign up, or the dashboard for people already signed in */
export function StartFreeLink() {
  const { data: session } = useSession();
  return (
    <Link href={session ? "/dashboard" : "/register"} className={planButton(false)}>
      {session ? "Open dashboard" : "Start free"}
    </Link>
  );
}

/** A paid plan when payments are on: the billing page, through sign-up when signed out */
export function BuyLink({ label }: { label: string }) {
  const { data: session } = useSession();
  return (
    <Link
      href={session ? "/billing" : `/register?callbackUrl=${encodeURIComponent("/billing")}`}
      className={planButton(true)}
    >
      {label}
    </Link>
  );
}
