"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { EmptyRow, ListCard, ListSkeleton, Pagination } from "@/components/layout/list-page";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { usePagedList } from "@/hooks/use-paged-list";
import { formatDate } from "@/lib/utils";
import { IconAction } from "@/components/ui/icon-action";
import { AssignPlanDialog } from "@/components/admin/assign-plan-dialog";
import { dateTime } from "@/components/billing/format";
import { PlanBadge } from "@/components/admin/plan-badge";
import { CreditCard, Search } from "lucide-react";

interface AdminUser {
  _id: string;
  name: string;
  email: string;
  signIn: "google" | "password" | "both";
  verified: boolean;
  isAdmin: boolean;
  createdAt: string;
  plan: { _id: string; name: string; price: number; isPublic: boolean };
  planAssignedAt: string | null;
  /** When a paid plan running now ends */
  planEndsAt: string | null;
  planNote: string;
  invoices: number;
  invoicesThisMonth: number;
  emailsThisMonth: number;
  lastInvoiceAt: string | null;
}

const SIGN_IN = { google: "Google", password: "Password", both: "Google and password" };

export default function AdminUsersPage() {
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [changing, setChanging] = useState<AdminUser | null>(null);

  // Searches once typing pauses, not on every key
  useEffect(() => {
    const timer = setTimeout(() => setSearch(typed.trim()), 300);
    return () => clearTimeout(timer);
  }, [typed]);

  const list = usePagedList<AdminUser>("/api/admin/users", { search });
  const { items: users, total } = list;

  if (list.firstLoad) {
    return (
      <DashboardLayout>
        <ListSkeleton />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <ListCard title="All Users" aside={`${total} ${total === 1 ? "user" : "users"}`}>
        <div className="px-5 pb-3 pt-2">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              placeholder="Search by name or email"
              aria-label="Search users"
              className="pl-9"
            />
          </div>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>User</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead>Sign-in</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="text-right">Invoices</TableHead>
              <TableHead className="text-right">This month</TableHead>
              <TableHead className="text-right">Emails this month</TableHead>
              <TableHead>Last invoice</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length > 0 ? (
              users.map((user) => (
                <TableRow key={user._id}>
                  <TableCell className="min-w-[200px]">
                    <span className="flex items-center gap-2 font-semibold">
                      {user.name}
                      {user.isAdmin && (
                        <span className="rounded-full bg-info-bg px-2 text-[11px] font-medium leading-[18px] text-info">
                          Admin
                        </span>
                      )}
                    </span>
                    <span className="block text-[13px] text-muted-foreground">{user.email}</span>
                  </TableCell>
                  <TableCell className="min-w-[120px]">
                    <span className="flex flex-wrap items-center gap-1.5">
                      {user.plan.name}
                      {!user.plan.isPublic && <PlanBadge>Custom</PlanBadge>}
                    </span>
                    {user.planEndsAt && (
                      <span className="block text-[12px] text-muted-foreground">
                        until {dateTime(user.planEndsAt)}
                      </span>
                    )}
                    {user.planNote && (
                      <span className="block max-w-[200px] truncate text-[12px] text-muted-foreground" title={user.planNote}>
                        {user.planNote}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {SIGN_IN[user.signIn]}
                    {!user.verified && (
                      <span className="block text-[12px] text-muted-foreground">Email not verified</span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {formatDate(user.createdAt)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{user.invoices}</TableCell>
                  <TableCell className="text-right tabular-nums">{user.invoicesThisMonth}</TableCell>
                  <TableCell className="text-right tabular-nums">{user.emailsThisMonth}</TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {user.lastInvoiceAt ? formatDate(user.lastInvoiceAt) : "-"}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end">
                      <IconAction
                        icon={CreditCard}
                        label={`Change plan for ${user.name}`}
                        onClick={() => setChanging(user)}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <EmptyRow colSpan={9} title={search ? "No users match" : "No users yet"}>
                {search ? "Try another name or email." : undefined}
              </EmptyRow>
            )}
          </TableBody>
        </Table>
        <Pagination
          label="Users pages"
          page={list.page}
          pageSize={list.pageSize}
          total={total}
          totalPages={list.totalPages}
          loading={list.loading}
          setPage={list.setPage}
        />
      </ListCard>
      <AssignPlanDialog account={changing} onClose={() => setChanging(null)} onSaved={list.refresh} />
    </DashboardLayout>
  );
}
