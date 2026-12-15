"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/mode-toggle";

import { NAV_LINKS } from "@/constants/links";

export function Navbar() {
  const { data: session } = useSession();

  return (
    <header className="sticky top-0 z-50 border-b bg-background">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-7 px-4 sm:px-6">
        <Brand name="SmartInvoiceAi" />

        <nav aria-label="Main" className="hidden flex-1 gap-1 text-sm font-medium text-neu md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.name}
              href={link.href}
              className="rounded-lg px-3 py-2 transition-colors hover:bg-muted hover:text-foreground"
            >
              {link.name}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <ModeToggle />
          {session ? (
            <Button asChild>
              <Link href="/dashboard">Dashboard</Link>
            </Button>
          ) : (
            <>
              <Button variant="ghost" className="max-sm:px-2" asChild>
                <Link href="/login">Login</Link>
              </Button>
              <Button className="max-sm:hidden" asChild>
                <Link href="/register">Get Started</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
