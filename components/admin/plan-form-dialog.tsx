"use client";

import { useState } from "react";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { TextField } from "@/components/forms/text-field";
import { useToast } from "@/hooks/use-toast";
import { LIMITS, type AdminPlan } from "@/components/admin/plan-types";

interface PlanFormProps {
  onClose: () => void;
  /** The plan to edit; leave out to create one */
  plan?: AdminPlan | null;
  /** Makes a custom plan for this account and puts the account on it */
  forUser?: { _id: string; name: string } | null;
  /** Starting values for a new plan, e.g. the account's current plan */
  initial?: AdminPlan | null;
  onSaved: () => void;
}

export function PlanFormDialog({ open, ...props }: PlanFormProps & { open: boolean }) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && props.onClose()}>
      <DialogContent className="max-w-xl">
        <PlanForm {...props} />
      </DialogContent>
    </Dialog>
  );
}

const toField = (value: number | null | undefined) => (value == null ? "" : String(value));

// Separate component: it is created fresh each time the dialog opens
function PlanForm({ onClose, plan, forUser, initial, onSaved }: PlanFormProps) {
  const { toast } = useToast();
  const start = plan || initial;
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: plan?.name ?? (forUser ? `Custom for ${forUser.name}` : ""),
    description: start?.description ?? "",
    price: plan ? String(plan.price) : toField(start?.price),
    interval: start?.interval ?? "month",
    invoicesPerMonth: toField(start?.limits.invoicesPerMonth),
    emailsPerMonth: toField(start?.limits.emailsPerMonth),
    aiFillsPerMonth: toField(start?.limits.aiFillsPerMonth),
    features: (start?.features ?? []).join("\n"),
    isPublic: forUser ? false : (plan?.isPublic ?? true),
    ownEmail: start?.ownEmail ?? false,
    note: "",
  });
  const set = (field: keyof typeof form) => (value: string | boolean) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      // An empty limit is unlimited
      const limit = (value: string) => (value.trim() === "" ? null : Math.floor(Number(value)));
      const response = await fetch(plan ? `/api/admin/plans/${plan._id}` : "/api/admin/plans", {
        method: plan ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          description: form.description,
          price: Number(form.price) || 0,
          interval: form.interval,
          limits: {
            invoicesPerMonth: limit(form.invoicesPerMonth),
            emailsPerMonth: limit(form.emailsPerMonth),
            aiFillsPerMonth: limit(form.aiFillsPerMonth),
          },
          features: form.features.split("\n").map((line) => line.trim()).filter(Boolean),
          isPublic: form.isPublic,
          ownEmail: form.ownEmail,
          ...(forUser && { assignTo: forUser._id, note: form.note }),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to save the plan");

      toast({
        title: "Success",
        description: forUser
          ? `${forUser.name} is now on ${data.name}`
          : `${data.name} ${plan ? "updated" : "created"}`,
      });
      onClose();
      onSaved();
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save the plan",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {plan ? "Edit Plan" : forUser ? `Custom Plan for ${forUser.name}` : "Add Plan"}
        </DialogTitle>
        <DialogDescription>
          {plan
            ? `Changes apply at once to the ${plan.users} ${plan.users === 1 ? "account" : "accounts"} on this plan.`
            : forUser
              ? "A private plan with the price and limits you agreed. The account is moved to it when you save."
              : "Leave a limit empty for unlimited."}
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField label="Name" required value={form.name} onChange={set("name")} maxLength={60} />
        <TextField
          label="Description"
          value={form.description}
          onChange={set("description")}
          maxLength={200}
          placeholder="e.g. For businesses that invoice every day"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField
            label="Price (₹)"
            type="number"
            min={0}
            step="1"
            value={form.price}
            onChange={set("price")}
            placeholder="0"
            hint="0 makes it a free plan"
          />
          <div className="space-y-2">
            <p id="plan-interval-label" className="text-sm font-medium leading-none">
              Billed every
            </p>
            <div role="radiogroup" aria-labelledby="plan-interval-label" className="flex gap-2">
              {(["month", "year"] as const).map((interval) => (
                <label
                  key={interval}
                  className="flex flex-1 cursor-pointer items-center gap-2 rounded-lg border border-input px-3 py-2 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/10"
                >
                  <input
                    type="radio"
                    name="plan-interval"
                    value={interval}
                    checked={form.interval === interval}
                    onChange={() => set("interval")(interval)}
                    className="accent-primary"
                  />
                  {interval === "month" ? "Month" : "Year"}
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {LIMITS.map(({ key, label }) => (
            <TextField
              key={key}
              label={label}
              type="number"
              min={0}
              step="1"
              value={form[key]}
              onChange={set(key)}
              placeholder="Unlimited"
            />
          ))}
        </div>

        <div className="space-y-2">
          <Label htmlFor="plan-features">Features</Label>
          <Textarea
            id="plan-features"
            rows={3}
            value={form.features}
            onChange={(e) => set("features")(e.target.value)}
            placeholder={"One per line, e.g.\nUnlimited invoices\nPriority support"}
          />
          <p className="text-xs text-muted-foreground">Shown on the pricing page</p>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
          <div>
            <Label htmlFor="plan-own-email">Send from own email</Label>
            <p className="text-xs text-muted-foreground">
              Accounts on this plan can send invoice emails from their own mailbox (SMTP). Without it,
              emails go through Resend.
            </p>
          </div>
          <Switch id="plan-own-email" checked={form.ownEmail} onChange={set("ownEmail")} />
        </div>

        {forUser ? (
          <div className="space-y-2">
            <Label htmlFor="plan-note">Note</Label>
            <Textarea
              id="plan-note"
              rows={2}
              maxLength={300}
              value={form.note}
              onChange={(e) => set("note")(e.target.value)}
              placeholder="e.g. Agreed on a call, billed by invoice every quarter"
            />
          </div>
        ) : (
          <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
            <div>
              <Label htmlFor="plan-public">Public</Label>
              <p className="text-xs text-muted-foreground">
                {plan?.isDefault
                  ? "The default plan is always public."
                  : "Off for a custom plan that only the accounts you choose get."}
              </p>
            </div>
            {!plan?.isDefault && (
              <Switch id="plan-public" checked={form.isPublic} onChange={set("isPublic")} />
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : plan ? "Update" : forUser ? "Create and assign" : "Create plan"}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
