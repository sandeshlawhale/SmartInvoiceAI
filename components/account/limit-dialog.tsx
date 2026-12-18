"use client";

import { Gauge } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CONTACT_EMAIL } from "@/constants/links";
import { useAccountStore } from "@/store/useAccountStore";

/** Shown when a plan limit stops something, with the way to get more. */
export function LimitDialog() {
  const { limitReached: limit, closeLimit, openSettings, account } = useAccountStore();
  const pass = limit?.period === "pass";
  // Until the account has loaded, assume Pro can be bought; the billing page says if not
  const canBuy = account ? account.billing.canBuy : !pass;
  const noun = limit?.noun ?? "";
  const resets =
    limit &&
    new Date(limit.resetsAt).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      timeZone: "Asia/Kolkata",
    });

  return (
    <Dialog open={!!limit} onOpenChange={(open) => !open && closeLimit()}>
      <DialogContent className="max-w-md">
        {limit && (
          <>
            <DialogHeader>
              <span className="mb-2 grid h-10 w-10 place-items-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <Gauge className="h-5 w-5" />
              </span>
              <DialogTitle>
                {limit.limit === 0
                  ? `Your plan doesn't include ${noun}`
                  : pass
                    ? `You've used all your ${noun}`
                    : `You've used all your ${noun} this month`}
              </DialogTitle>
              <DialogDescription>
                {limit.limit === 0
                  ? `Your ${limit.planName} plan doesn't include ${noun}.`
                  : pass
                    ? `Your ${limit.planName} plan includes ${limit.limit} ${noun} until it ends on ${resets}.`
                    : `Your ${limit.planName} plan includes ${limit.limit} ${noun} a month. More become available on ${resets}.`}
              </DialogDescription>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
              {canBuy ? (
                <>Need more now? Pro lifts the limits for 31 days, with one payment that never renews. </>
              ) : (
                <>
                  Need more now? Write to{" "}
                  <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-link hover:underline">
                    {CONTACT_EMAIL}
                  </a>{" "}
                  for a bigger or custom plan.{" "}
                </>
              )}
              Nothing you entered has been lost.
            </p>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  closeLimit();
                  openSettings("usage");
                }}
              >
                See usage
              </Button>
              {canBuy ? (
                // A new tab, so the work on this page stays as it is
                <Button asChild onClick={closeLimit}>
                  <a href="/billing" target="_blank" rel="noopener">
                    See plans
                  </a>
                </Button>
              ) : (
                <Button onClick={closeLimit}>OK</Button>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
