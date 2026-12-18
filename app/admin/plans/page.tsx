"use client";

import { useCallback, useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { EmptyRow, ListCard, ListSkeleton, PageAction } from "@/components/layout/list-page";
import { PlanBadge } from "@/components/admin/plan-badge";
import { PlanFormDialog } from "@/components/admin/plan-form-dialog";
import { formatLimit, formatPrice, LIMITS, type AdminPlan } from "@/components/admin/plan-types";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { IconAction } from "@/components/ui/icon-action";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Archive, ArchiveRestore, Edit, Star, Trash2 } from "lucide-react";

export default function AdminPlansPage() {
  const [plans, setPlans] = useState<AdminPlan[] | null>(null);
  const [editing, setEditing] = useState<AdminPlan | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<AdminPlan | null>(null);
  const { toast } = useToast();

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/plans");
      if (!response.ok) throw new Error("Failed to load plans");
      setPlans(await response.json());
    } catch (error) {
      console.error(error);
      toast({ title: "Error", description: "Could not load the plans.", variant: "destructive" });
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const change = async (plan: AdminPlan, method: "PATCH" | "DELETE", body?: object, done?: string) => {
    try {
      const response = await fetch(`/api/admin/plans/${plan._id}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to change the plan");
      if (done) toast({ title: "Success", description: done });
      load();
    } catch (error) {
      toast({
        title: "Not changed",
        description: error instanceof Error ? error.message : "Failed to change the plan",
        variant: "destructive",
      });
    }
  };

  const openForm = (plan: AdminPlan | null) => {
    setEditing(plan);
    setFormOpen(true);
  };

  if (!plans) {
    return (
      <DashboardLayout>
        <ListSkeleton />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout actions={<PageAction label="Add Plan" onClick={() => openForm(null)} />}>
      <ListCard title="All Plans" aside={`${plans.length} ${plans.length === 1 ? "plan" : "plans"}`}>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Plan</TableHead>
              <TableHead>Price</TableHead>
              {LIMITS.map(({ key, label }) => (
                <TableHead key={key} className="text-right">
                  {label}
                </TableHead>
              ))}
              <TableHead className="text-right">Accounts</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {plans.length > 0 ? (
              plans.map((plan) => (
                <TableRow key={plan._id} className={cn(plan.archived && "opacity-60")}>
                  <TableCell className="min-w-[220px]">
                    <span className="flex flex-wrap items-center gap-1.5 font-semibold">
                      {plan.name}
                      {plan.isDefault && <PlanBadge tone="info">Default</PlanBadge>}
                      {!plan.isPublic && <PlanBadge>Custom</PlanBadge>}
                      {plan.ownEmail && <PlanBadge>Own email</PlanBadge>}
                      {plan.archived && <PlanBadge>Archived</PlanBadge>}
                    </span>
                    <span className="block text-[13px] text-muted-foreground">
                      {plan.madeFor ? `Made for ${plan.madeFor.name} (${plan.madeFor.email})` : plan.description}
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{formatPrice(plan)}</TableCell>
                  {LIMITS.map(({ key }) => (
                    <TableCell key={key} className="text-right tabular-nums">
                      {formatLimit(plan.limits[key])}
                    </TableCell>
                  ))}
                  <TableCell className="text-right tabular-nums">{plan.users}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-0.5">
                      <IconAction icon={Edit} label={`Edit ${plan.name}`} onClick={() => openForm(plan)} />
                      {!plan.isDefault && !plan.archived && plan.isPublic && (
                        <IconAction
                          icon={Star}
                          label={`Make ${plan.name} the default plan`}
                          onClick={() =>
                            change(plan, "PATCH", { isDefault: true }, `New accounts now start on ${plan.name}`)
                          }
                        />
                      )}
                      {!plan.isDefault && (
                        <IconAction
                          icon={plan.archived ? ArchiveRestore : Archive}
                          label={plan.archived ? `Restore ${plan.name}` : `Archive ${plan.name}`}
                          onClick={() =>
                            change(
                              plan,
                              "PATCH",
                              { archived: !plan.archived },
                              plan.archived ? `${plan.name} can be given again` : `${plan.name} archived`
                            )
                          }
                        />
                      )}
                      {!plan.isDefault && (
                        <IconAction
                          icon={Trash2}
                          label={`Delete ${plan.name}`}
                          danger
                          onClick={() => setDeleting(plan)}
                        />
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <EmptyRow colSpan={7} title="No plans yet" />
            )}
          </TableBody>
        </Table>
      </ListCard>

      <p className="mt-3 text-[13px] text-muted-foreground">
        Archived plans can no longer be given, but accounts on them keep them. A plan can be deleted
        only when no account is on it.
      </p>

      <PlanFormDialog open={formOpen} plan={editing} onClose={() => setFormOpen(false)} onSaved={load} />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) change(deleting, "DELETE", undefined, `${deleting.name} deleted`);
          setDeleting(null);
        }}
        title={`Delete ${deleting?.name}?`}
        description="The plan is removed for good. This cannot be undone."
      />
    </DashboardLayout>
  );
}
