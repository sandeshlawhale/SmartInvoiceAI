"use client";

import React, { useCallback, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Sidebar } from "@/components/sidebar";
import { SettingsDialog } from "@/components/account/settings-dialog";
import { LimitDialog } from "@/components/account/limit-dialog";
import { MenuContext, PageHeader } from "@/components/layout/page-header";
import { cn } from "@/lib/utils";

interface DashboardLayoutProps {
  children: React.ReactNode;
  /** Main action of the page, shown next to its title */
  actions?: React.ReactNode;
  /** For pages with a full-height invoice: they place the PageHeader themselves */
  ownHeader?: boolean;
}

export function DashboardLayout({ children, actions, ownHeader }: DashboardLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const openMenu = useCallback(() => setMenuOpen(true), []);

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

      <MenuContext.Provider value={openMenu}>
        <div className="min-w-0">
          <main
            className={cn(
              "mx-auto max-w-[1360px] px-4 pb-12 pt-5 lg:px-8 lg:pb-14",
              // The same space as above, or the full-height invoice moves at the end of the page
              ownHeader && "xl:pb-5"
            )}
          >
            {!ownHeader && <PageHeader actions={actions} className="mb-5" />}
            {children}
          </main>
        </div>
      </MenuContext.Provider>

      <SettingsDialog />
      <LimitDialog />
    </div>
  );
}
