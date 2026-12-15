"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/mode-toggle";
import { Check, Menu } from "lucide-react";
import { useSaveStatusStore } from "@/store/useSaveStatusStore";

const getPageTitle = (path: string) => {
  if (path.startsWith("/dashboard")) return "Dashboard";
  if (path.startsWith("/invoice/generator")) return "Invoice Generator";
  if (path.startsWith("/invoice/reader")) return "Invoice Reader";
  if (path.startsWith("/invoice")) return "Invoice Tracker";
  if (path.startsWith("/customers")) return "Customers";
  if (path.startsWith("/products")) return "Products";
  if (path.startsWith("/settings/customize")) return "Customize Invoice";
  if (path.startsWith("/settings/email")) return "Email Template";
  if (path.startsWith("/settings")) return "Profiles";
  if (path.startsWith("/reports")) return "Reports";
  return "";
};

interface NavbarProps {
  actions?: React.ReactNode;
  onOpenMenu: () => void;
}

export function Navbar({ actions, onOpenMenu }: NavbarProps) {
  const pathname = usePathname();
  const title = getPageTitle(pathname || "");
  const { saveStatus } = useSaveStatusStore();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-card px-4 lg:px-8">
      <Button
        variant="ghost"
        size="icon"
        className="-ml-2 lg:hidden"
        onClick={onOpenMenu}
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </Button>
      {title && <h1 className="truncate text-lg font-semibold tracking-tight">{title}</h1>}
      {pathname === "/settings/customize" && (
        <div className="text-[13px] text-muted-foreground" aria-live="polite">
          {saveStatus === "saving" && "Saving changes..."}
          {saveStatus === "saved" && (
            <span className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-ok" /> All changes saved
            </span>
          )}
          {saveStatus === "error" && <span className="text-bad">Error saving changes</span>}
        </div>
      )}
      <div className="ml-auto flex shrink-0 items-center gap-2">
        {actions}
        <ModeToggle />
      </div>
    </header>
  );
}
