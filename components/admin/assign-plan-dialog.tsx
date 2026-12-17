"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PlanFormDialog } from "@/components/admin/plan-form-dialog";
import { formatLimit, formatPrice, LIMITS, type AdminPlan } from "@/components/admin/plan-types";
import { useToast } from "@/hooks/use-toast";
import { Sparkles } from "lucide-react";
import { dateTime } from "@/components/billing/format";

/** One sentence on what saving does, since paid plans end on their own */
function whatHappens(account: PlanAccount, plan: AdminPlan) {
  const running = !!account.planEndsAt;
  if (plan.price === 0) {
    return running
      ? `${account.plan.name} ends now and ${account.name} stays on ${plan.name}. Free plans don't end.`
      : `Free plans don't end.`;
  }
  const days = DAYS[plan.interval];
  if (running && plan._id === account.plan._id) {
    return `Adds ${days} days after the current end, ${dateTime(account.planEndsAt!)}. Then back to Free on its own.`;
  }
  return `${plan.name} starts now and lasts ${days} days${running ? `, replacing ${account.plan.name}` : ""}. Then ${account.name} goes back to Free on its own.`;
}

export interface PlanAccount {
  _id: string;
  name: string;
  email: string;
  plan: { _id: string; name: string; price?: number };
  /** When a paid plan running now ends */
  planEndsAt?: string | null;
  planNote: string;
}

const DAYS = { month: 31, year: 365 } as const;

interface AssignPlanProps {
  account: PlanAccount | null;
  onClose: () => void;
  onSaved: () => void;
}

/** Moves an account to another plan, or to a custom plan made for it. */
export function AssignPlanDialog({ account, onClose, onSaved }: AssignPlanProps) {
  const [customOpen, setCustomOpen] = useState(false);
  const [plans, setPlans] = useState<AdminPlan[]>([]);

  return (
    <>
      <Dialog open={!!account && !customOpen} onOpenChange={(isOpen) => !isOpen && onClose()}>
        <DialogContent className="max-w-lg">
          {account && (
            <AssignPlanForm
              account={account}
              onClose={onClose}
              onSaved={onSaved}
              onPlansLoaded={setPlans}
              onCustom={() => setCustomOpen(true)}
            />
          )}
        </DialogContent>
      </Dialog>
      <PlanFormDialog
        open={!!account && customOpen}
        forUser={account}
        // Starts from the account's current plan, so only the differences need typing
        initial={plans.find((plan) => plan._id === account?.plan._id) ?? null}
        onClose={() => setCustomOpen(false)}
        onSaved={() => {
          onClose();
          onSaved();
        }}
      />
    </>
  );
}

function AssignPlanForm({
  account,
  onClose,
  onSaved,
  onPlansLoaded,
  onCustom,
}: Omit<AssignPlanProps, "account"> & {
  account: PlanAccount;
  onPlansLoaded: (plans: AdminPlan[]) => void;
  onCustom: () => void;
}) {
  const { toast } = useToast();
  const [plans, setPlans] = useState<AdminPlan[] | null>(null);
  const [planId, setPlanId] = useState(account.plan._id);
  const [note, setNote] = useState(account.planNote);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/plans")
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((data: AdminPlan[]) => {
        setPlans(data);
        onPlansLoaded(data);
      })
      .catch(() => toast({ title: "Error", description: "Could not load the plans.", variant: "destructive" }));
  }, [onPlansLoaded, toast]);

  // Archived plans cannot be given, but the account's own stays visible
  const choices = (plans ?? []).filter((plan) => !plan.archived || plan._id === account.plan._id);
  const publicPlans = choices.filter((plan) => plan.isPublic);
  const customPlans = choices.filter((plan) => !plan.isPublic);
  const selected = choices.find((plan) => plan._id === planId);

  const save = async () => {
    setSaving(true);
    try {
      const response = await fetch(`/api/admin/users/${account._id}/plan`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, note }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to change the plan");
      toast({
        title: "Success",
        description: data.pass
          ? `${account.name} is on ${data.plan.name} until ${dateTime(data.pass.endsAt)}`
          : `${account.name} is now on ${data.plan.name}`,
      });
      onClose();
      onSaved();
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to change the plan",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Change Plan</DialogTitle>
        <DialogDescription>
          {account.name} ({account.email}) is on {account.plan.name}
          {account.planEndsAt ? ` until ${dateTime(account.planEndsAt)}` : ""}.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="assign-plan">Plan</Label>
          <Select value={planId} onValueChange={setPlanId} disabled={!plans}>
            <SelectTrigger id="assign-plan">
              <SelectValue placeholder={plans ? "Choose a plan" : "Loading plans..."} />
            </SelectTrigger>
            <SelectContent>
              {publicPlans.length > 0 && (
                <SelectGroup>
                  <SelectLabel>Plans</SelectLabel>
                  {publicPlans.map((plan) => (
                    <SelectItem key={plan._id} value={plan._id}>
                      {plan.name} · {formatPrice(plan)}
                    </SelectItem>
                  ))}
                </SelectGroup>
              )}
              {customPlans.length > 0 && (
                <SelectGroup>
                  <SelectLabel>Custom plans</SelectLabel>
                  {customPlans.map((plan) => (
                    <SelectItem key={plan._id} value={plan._id}>
                      {plan.name} · {formatPrice(plan)}
                    </SelectItem>
                  ))}
                </SelectGroup>
              )}
            </SelectContent>
          </Select>
          {selected && (
            <p className="text-xs text-muted-foreground">
              {LIMITS.map(({ key, label }) => `${label}: ${formatLimit(selected.limits[key])}`).join(" · ")}
            </p>
          )}
          {selected && <p className="rounded-md bg-muted p-2.5 text-[13px]">{whatHappens(account, selected)}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="assign-note">Note</Label>
          <Textarea
            id="assign-note"
            rows={2}
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Paid by bank transfer until March"
          />
        </div>

        <button
          type="button"
          onClick={onCustom}
          disabled={!plans}
          className="flex w-full items-center gap-3 rounded-lg border border-dashed p-3 text-left text-sm transition-colors hover:bg-muted disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4 shrink-0 text-info" />
          <span>
            <span className="block font-medium">Make a custom plan for {account.name}</span>
            <span className="block text-xs text-muted-foreground">
              Your own price and limits, only for this account
            </span>
          </span>
        </button>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={save} disabled={saving || !selected}>
          {saving ? "Saving..." : "Save"}
        </Button>
      </DialogFooter>
    </>
  );
}
