"use client";

import React from "react";
import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Moon, Sun, Check } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useSaveStatusStore } from "@/store/useSaveStatusStore";

export function Navbar() {
  const { setTheme, theme } = useTheme();
  const pathname = usePathname();

  const getPageTitle = (path: string) => {
    if (path.startsWith("/dashboard")) return "Dashboard";
    if (path.startsWith("/invoice/generator")) return "Invoice Generator";
    if (path.startsWith("/invoice/reader")) return "Invoice Reader";
    if (path.startsWith("/invoice")) return "Invoice Tracker";
    if (path.startsWith("/customers")) return "Customers";
    if (path.startsWith("/products")) return "Products";
    if (path.startsWith("/settings/customize")) return "Customize Invoice";
    if (path.startsWith("/settings")) return "Profiles";
    if (path.startsWith("/reports")) return "Reports";
    return "";
  };

  const title = getPageTitle(pathname || "");
  const { saveStatus } = useSaveStatusStore();

  return (
    <Card className="flex h-16 items-center justify-between px-6 shrink-0">
      <div className="flex items-center gap-4">
        {title && (
          <h1 className="text-xl font-bold tracking-tight text-foreground animate-in fade-in slide-in-from-left-3 duration-200">
            {title}
          </h1>
        )}
        {pathname === "/settings/customize" && (
          <div className="flex items-center gap-2 px-2 py-1 rounded-md bg-muted/40 border border-border/40 animate-in fade-in duration-200">
            {saveStatus === "saving" && (
              <span className="text-xs text-muted-foreground animate-pulse">
                Saving changes...
              </span>
            )}
            {saveStatus === "saved" && (
              <span className="text-xs text-emerald-600 flex items-center gap-1">
                <Check className="h-3 w-3" /> All changes saved
              </span>
            )}
            {saveStatus === "error" && (
              <span className="text-xs text-destructive">Error saving changes</span>
            )}
          </div>
        )}
      </div>
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === "light" ? "dark" : "light")}
        >
          <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          <span className="sr-only">Toggle theme</span>
        </Button>
      </div>
    </Card>
  );
}
