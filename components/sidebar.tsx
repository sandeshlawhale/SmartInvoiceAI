"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useTheme } from "next-themes";
import {
  LayoutDashboard,
  FileText,
  Users,
  Package,
  Settings,
  Receipt,
  ScanLine,
  Palette,
  Mail,
  LogOut,
  Moon,
  Sun,
  ChevronUp,
  User as UserIcon,
  ShieldCheck,
  UsersRound,
  Layers,
  Gauge,
  CreditCard,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Brand } from "@/components/brand";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAccountStore } from "@/store/useAccountStore";

const navigation = [
  { items: [{ name: "Dashboard", href: "/dashboard", icon: LayoutDashboard }] },
  {
    title: "Invoices",
    items: [
      { name: "Invoice Generator", href: "/invoice/generator", icon: FileText },
      { name: "Invoice Tracker", href: "/invoice", icon: Receipt },
      { name: "Invoice Reader", href: "/invoice/reader", icon: ScanLine, badge: "Soon" },
    ],
  },
  {
    title: "Records",
    items: [
      { name: "Customers", href: "/customers", icon: Users },
      { name: "Products", href: "/products", icon: Package },
    ],
  },
  {
    title: "Setup",
    items: [
      { name: "Profiles", href: "/settings", icon: Settings },
      { name: "Customize Invoice", href: "/settings/customize", icon: Palette },
      { name: "Email Template", href: "/settings/email", icon: Mail },
    ],
  },
];

/** Only for admins. The admin pages and APIs check this again themselves. */
const adminNavigation = {
  title: "Admin",
  items: [
    { name: "Overview", href: "/admin", icon: ShieldCheck },
    { name: "Users", href: "/admin/users", icon: UsersRound },
    { name: "Plans", href: "/admin/plans", icon: Layers },
  ],
};

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
  badge?: string;
}

/** Fills its container, so it works as a column and as a drawer. */
export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  // resolvedTheme, so the first click also works while the theme follows the system
  const { setTheme, resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const ThemeIcon = isDark ? Sun : Moon;
  const user = session?.user as { name?: string | null; email?: string | null; image?: string | null } | undefined;
  const sections = session?.user?.isAdmin ? [...navigation, adminNavigation] : navigation;
  const { account, load, openSettings } = useAccountStore();

  useEffect(() => {
    if (session) load();
  }, [session, load]);

  // Opened from the drawer on phones: close the drawer so the window is in front
  const open = (section: "usage" | "account") => {
    onNavigate?.();
    openSettings(section);
  };

  return (
    <div className="flex h-full flex-col bg-card">
      <Brand className="h-16 shrink-0 px-5" />

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pb-4 pt-1">
        {sections.map(({ title, items }) => (
          <div key={title || "home"}>
            {title && (
              <h2 className="px-2.5 pb-1.5 pt-[18px] text-xs font-medium text-muted-foreground">
                {title}
              </h2>
            )}
            <ul className="space-y-0.5">
              {(items as NavItem[]).map((item) => {
                const isActive = pathname === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors max-lg:h-11",
                        isActive
                          ? "bg-info-bg font-semibold text-info"
                          : "font-medium text-neu hover:bg-muted"
                      )}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {item.name}
                      {item.badge && (
                        <span className="ml-auto rounded-full bg-neu-bg px-2 text-[11px] font-medium leading-[18px] text-neu">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t p-3">
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Account menu"
            className="flex w-full items-center gap-2.5 rounded-lg p-2 text-left transition-colors hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Avatar className="h-8 w-8">
              <AvatarImage src={user?.image || ""} alt="" />
              <AvatarFallback className="bg-info-bg text-sm font-semibold text-info">
                {user?.name?.charAt(0) || <UserIcon className="h-4 w-4" />}
              </AvatarFallback>
            </Avatar>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-sm font-semibold">{user?.name}</span>
              <span className="mt-0.5 flex h-[18px] items-center">
                {account ? (
                  <span className="truncate rounded-full bg-info-bg px-2 text-[11px] font-medium leading-[18px] text-info">
                    {account.plan.name}
                  </span>
                ) : (
                  <span className="h-[18px] w-12 animate-pulse rounded-full bg-muted" />
                )}
              </span>
            </span>
            <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56" side="top">
            <div className="px-2 py-1.5">
              <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => open("usage")}>
              <Gauge className="mr-2 h-4 w-4" />
              Usage
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/billing" onClick={onNavigate}>
                <CreditCard className="mr-2 h-4 w-4" />
                Plan &amp; billing
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => open("account")}>
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setTheme(isDark ? "light" : "dark")}>
              <ThemeIcon className="mr-2 h-4 w-4" />
              {isDark ? "Light mode" : "Dark mode"}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => signOut({ callbackUrl: "/login" })}>
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
