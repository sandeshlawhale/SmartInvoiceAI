"use client";

import { createContext, useContext } from "react";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PAGES: Record<string, { title: string; intro: string }> = {
  "/dashboard": { title: "Dashboard", intro: "Overview of your invoice management" },
  "/invoice": { title: "Invoice Tracker", intro: "View and manage all your invoices" },
  "/invoice/generator": { title: "Invoice Generator", intro: "Create and manage invoices" },
  "/invoice/reader": {
    title: "Invoice Reader",
    intro: "Upload and extract invoice data using OCR + AI",
  },
  "/customers": { title: "Customers", intro: "Manage your customer database" },
  "/products": { title: "Products", intro: "Manage your product catalog" },
  "/settings": { title: "Profiles", intro: "Manage your seller profiles" },
  "/settings/customize": {
    title: "Customize Invoice",
    intro: "Choose how your invoices look",
  },
  "/settings/email": {
    title: "Email Template",
    intro: "Configure the default subject, message, and review links for your invoice emails.",
  },
  "/billing": { title: "Plan & billing", intro: "Your plan, buying Pro, and what you've paid" },
  "/admin": { title: "Admin Overview", intro: "Accounts and usage across the whole app" },
  "/admin/users": { title: "Users", intro: "Everyone who has an account, and how much they use it" },
  "/admin/plans": { title: "Plans", intro: "The plans accounts can be on, with their prices and limits" },
};

/** Opens the sidebar on phones and tablets. */
export const MenuContext = createContext<() => void>(() => {});

interface PageHeaderProps {
  /** Main action of the page */
  actions?: React.ReactNode;
  className?: string;
}

/** Title and intro of the current page. DashboardLayout shows it above the page. */
export function PageHeader({ actions, className }: PageHeaderProps) {
  const openMenu = useContext(MenuContext);
  const page = PAGES[usePathname() || ""];

  return (
    <header className={cn("flex items-start gap-3", className)}>
      <Button
        variant="ghost"
        size="icon"
        className="-ml-2 shrink-0 lg:hidden"
        onClick={openMenu}
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </Button>
      {page && (
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold leading-7 tracking-tight">{page.title}</h1>
          <p className="text-sm text-muted-foreground">{page.intro}</p>
        </div>
      )}
      {actions && <div className="ml-auto flex shrink-0 gap-2">{actions}</div>}
    </header>
  );
}
