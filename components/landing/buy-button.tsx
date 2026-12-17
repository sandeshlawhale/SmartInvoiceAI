"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Goes to the billing page, through sign-up for people who are not signed in. */
export function BuyButton({ label, className }: { label: string; className?: string }) {
  const { data: session } = useSession();
  return (
    <Button size="lg" className={cn("h-12 rounded-xl px-6 text-[15px]", className)} asChild>
      <Link href={session ? "/billing" : `/register?callbackUrl=${encodeURIComponent("/billing")}`}>
        {label}
        <ArrowRight className="h-4 w-4" />
      </Link>
    </Button>
  );
}
