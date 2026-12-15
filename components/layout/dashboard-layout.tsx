"use client";

import React, { useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Sidebar } from "@/components/sidebar";
import { Navbar } from "@/components/navbar";

interface DashboardLayoutProps {
  children: React.ReactNode;
  /** Main action of the page, shown in the top bar */
  actions?: React.ReactNode;
}

export function DashboardLayout({ children, actions }: DashboardLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen border-r lg:block">
        <Sidebar />
      </aside>

      {/* The same sidebar as a drawer on phones and tablets */}
      <DialogPrimitive.Root open={menuOpen} onOpenChange={setMenuOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 left-0 z-50 w-[272px] border-r bg-card duration-150 focus:outline-none data-[state=open]:animate-in data-[state=open]:slide-in-from-left lg:hidden"
          >
            <DialogPrimitive.Title className="sr-only">Menu</DialogPrimitive.Title>
            <Sidebar onNavigate={() => setMenuOpen(false)} />
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <div className="min-w-0">
        <Navbar actions={actions} onOpenMenu={() => setMenuOpen(true)} />
        <main className="mx-auto max-w-[1360px] px-4 pb-12 pt-5 lg:px-8 lg:pb-14 lg:pt-7">
          {children}
        </main>
      </div>
    </div>
  );
}
