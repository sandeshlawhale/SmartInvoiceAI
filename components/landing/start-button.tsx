"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** The main call to action: sign up, or straight to the app for people already signed in. */
export function StartButton({ label = "Start free", className }: { label?: string; className?: string }) {
  const { data: session } = useSession();

  return (
    <Button size="lg" className={cn("h-12 rounded-xl px-6 text-[15px] shadow-[0_8px_24px_-8px_hsl(var(--primary)/0.6)]", className)} asChild>
      <Link href={session ? "/dashboard" : "/register"}>
        {session ? "Open your dashboard" : label}
        <ArrowRight className="h-4 w-4" />
      </Link>
    </Button>
  );
}
