"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useTheme } from "next-themes";
import { Gauge, Monitor, Moon, Palette, Sun, User as UserIcon, X } from "lucide-react";
import { DialogOverlay, DialogPortal } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { CONTACT_EMAIL } from "@/constants/links";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  useAccountStore,
  type Account,
  type SettingsSection,
  type UsageMeter,
} from "@/store/useAccountStore";

const SECTIONS: { id: SettingsSection; name: string; icon: React.ElementType }[] = [
  { id: "usage", name: "Usage", icon: Gauge },
  { id: "account", name: "Account", icon: UserIcon },
  { id: "appearance", name: "Appearance", icon: Palette },
];

/** The settings window, opened from the account menu in the sidebar. */
export function SettingsDialog() {
  const { settingsOpen, section, setSection, closeSettings, account } = useAccountStore();

  return (
    <DialogPrimitive.Root open={settingsOpen} onOpenChange={(open) => !open && closeSettings()}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-1/2 z-50 flex h-[min(640px,90dvh)] w-[calc(100%-1.5rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border bg-card shadow-2xl duration-150 focus:outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
        >
          <header className="flex h-14 shrink-0 items-center justify-between border-b px-5">
            <DialogPrimitive.Title className="text-base font-semibold">Settings</DialogPrimitive.Title>
            <DialogPrimitive.Close className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </DialogPrimitive.Close>
          </header>

          <div className="flex min-h-0 flex-1 max-md:flex-col">
            <nav
              aria-label="Settings"
              className="shrink-0 border-b p-2 md:w-56 md:border-b-0 md:border-r md:p-3"
            >
              <ul className="flex gap-1 overflow-x-auto md:flex-col md:gap-0.5">
                {SECTIONS.map(({ id, name, icon: Icon }) => (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => setSection(id)}
                      aria-current={section === id ? "page" : undefined}
                      className={cn(
                        "flex h-9 w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-2.5 text-sm transition-colors",
                        section === id
                          ? "bg-info-bg font-semibold text-info"
                          : "font-medium text-neu hover:bg-muted"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {name}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>

            <main className="min-w-0 flex-1 overflow-y-auto p-5 md:p-7">
              {section === "appearance" ? (
                <AppearanceSection />
              ) : !account ? (
                <SectionSkeleton />
              ) : section === "usage" ? (
                <UsageSection account={account} />
              ) : (
                <AccountSection account={account} />
              )}
            </main>
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>
    </DialogPrimitive.Root>
  );
}

function SectionSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="space-y-5">
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-5 w-72" />
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}

const longDate = (date: string | Date) =>
  new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });

const shortDate = (date: string | Date) =>
  new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

/** How far through the period we are, 0 to 1, and which day it is. */
function monthProgress({ periodStart, resetsAt }: Account["usage"]) {
  const start = new Date(periodStart).getTime();
  const end = new Date(resetsAt).getTime();
  const fraction = Math.min(1, Math.max(0, (Date.now() - start) / (end - start)));
  const days = Math.round((end - start) / 86_400_000);
  return { fraction, day: Math.min(days, Math.floor(fraction * days) + 1), days };
}

/** One sentence on how the period is going, like "On track". */
function usageSummary(account: Account) {
  const resets = shortDate(account.usage.resetsAt);
  const pass = account.usage.kind === "pass";
  if (account.isAdmin) return "No limits. Admin accounts can use everything without a cap.";

  const limited = account.usage.metrics.filter((m): m is UsageMeter & { limit: number } => m.limit !== null);
  const full = limited.find((m) => m.used >= m.limit);
  if (full) {
    return pass
      ? `You've used all your ${full.noun} on ${account.plan.name}. It ends on ${resets}.`
      : `You've used all your ${full.noun} for this month. More on ${resets}.`;
  }

  const close = limited.find((m) => m.limit > 0 && m.used / m.limit >= 0.8);
  if (close) {
    return pass
      ? `Close to your limit for ${close.noun}. ${account.plan.name} ends on ${resets}.`
      : `Close to your limit for ${close.noun}. It resets on ${resets}.`;
  }

  return pass ? `On track. ${account.plan.name} runs until ${resets}.` : `On track. Your limits reset on ${resets}.`;
}

function UsageSection({ account }: { account: Account }) {
  const { usage, plan } = account;
  const closeSettings = useAccountStore((state) => state.closeSettings);
  const progress = monthProgress(usage);
  const resets = shortDate(usage.resetsAt);

  return (
    <div className="space-y-7">
      <div className="space-y-3 border-b pb-5">
        <h2 className="flex items-baseline gap-2 text-lg font-semibold">
          Your usage
          <span className="text-sm font-normal text-muted-foreground">{plan.name}</span>
        </h2>
        <p className="text-[15px] font-semibold">{usageSummary(account)}</p>
      </div>

      <ul className="space-y-7">
        {usage.metrics.map((meter) => (
          <UsageRow
            key={meter.key}
            meter={meter}
            resets={usage.kind === "pass" ? `Until ${resets}` : `Resets ${resets}`}
            progress={progress}
          />
        ))}
      </ul>

      <div className="rounded-lg border p-4 text-sm">
        <p className="font-semibold">
          {account.isAdmin ? "Admin account" : `${plan.name} plan`}
          {account.billing.pass && (
            <span className="font-normal text-muted-foreground"> · ends {longDate(account.billing.pass.endsAt)}</span>
          )}
        </p>
        <p className="mt-1 text-muted-foreground">
          {account.isAdmin ? (
            "Your use is still counted, so you can see it here, but nothing is ever blocked."
          ) : account.billing.canBuy ? (
            "Need more? Pro lifts the limits for 31 days, with one payment that never renews."
          ) : account.billing.pass ? (
            "It ends on its own. Nothing renews and you won't be charged again."
          ) : (
            <>
              Need more? Write to{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-link hover:underline">
                {CONTACT_EMAIL}
              </a>{" "}
              for a bigger or custom plan.
            </>
          )}
        </p>
        {!account.isAdmin && (account.billing.canBuy || account.billing.pass) && (
          <Button asChild size="sm" variant={account.billing.canBuy ? "default" : "outline"} className="mt-3">
            <Link href="/billing" onClick={closeSettings}>
              {account.billing.canBuy ? "See plans" : "Plan & billing"}
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}

function UsageRow({
  meter,
  resets,
  progress,
}: {
  meter: UsageMeter;
  resets: string;
  progress: ReturnType<typeof monthProgress>;
}) {
  const unlimited = meter.limit === null;
  const ratio = unlimited ? 0 : meter.limit === 0 ? 1 : Math.min(1, meter.used / meter.limit!);
  const percent = Math.round(ratio * 100);
  const tone = ratio >= 1 ? "bg-destructive" : ratio >= 0.8 ? "bg-amber-500" : "bg-primary";

  return (
    <li className="grid items-center gap-x-6 gap-y-2 sm:grid-cols-[minmax(0,160px)_minmax(0,1fr)_150px]">
      <div>
        <p className="text-sm font-medium">{meter.label}</p>
        <p className="text-[13px] text-muted-foreground">{resets}</p>
      </div>

      <div className="relative pb-5">
        <div
          role={unlimited ? undefined : "progressbar"}
          aria-label={unlimited ? undefined : `${meter.label} used`}
          aria-valuenow={unlimited ? undefined : percent}
          aria-valuemin={unlimited ? undefined : 0}
          aria-valuemax={unlimited ? undefined : 100}
          className="h-2 overflow-hidden rounded-full bg-muted"
        >
          {!unlimited && <div className={cn("h-full rounded-full", tone)} style={{ width: `${percent}%` }} />}
        </div>
        {/* Where we are in the month, to compare the bar with */}
        <span
          aria-hidden
          className="absolute -top-1 h-4 w-0.5 rounded-full bg-foreground/70"
          style={{ left: `${progress.fraction * 100}%` }}
        />
        <span
          className="absolute top-3 -translate-x-1/2 whitespace-nowrap text-[12px] text-muted-foreground"
          style={{ left: `clamp(48px, ${progress.fraction * 100}%, calc(100% - 48px))` }}
        >
          Day {progress.day} of {progress.days}
        </span>
      </div>

      <p className="text-right text-sm tabular-nums max-sm:text-left">
        {unlimited ? (
          <>
            <span className="font-semibold">{meter.used.toLocaleString("en-IN")}</span>
            <span className="text-muted-foreground"> used · Unlimited</span>
          </>
        ) : (
          <>
            <span className="font-semibold">{meter.used.toLocaleString("en-IN")}</span>
            <span className="text-muted-foreground"> / {meter.limit!.toLocaleString("en-IN")}</span>
            <span className="ml-3 font-semibold">{percent}%</span>
          </>
        )}
      </p>
    </li>
  );
}

const SIGN_IN = { google: "Google", password: "Email and password", both: "Google, and email and password" };

function AccountSection({ account }: { account: Account }) {
  const rows: [string, string][] = [
    ["Name", account.name],
    ["Email", account.email],
    ["Sign-in", SIGN_IN[account.signIn]],
    ["Plan", account.plan.name],
    [
      "Member since",
      new Date(account.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      }),
    ],
  ];
  return (
    <div className="space-y-5">
      <h2 className="text-lg font-semibold">Account</h2>
      <dl className="divide-y rounded-lg border">
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[160px_minmax(0,1fr)]">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="break-words font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const THEMES = [
  { id: "light", name: "Light", icon: Sun },
  { id: "dark", name: "Dark", icon: Moon },
  { id: "system", name: "System", icon: Monitor },
] as const;

function AppearanceSection() {
  const { theme, setTheme } = useTheme();
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold">Appearance</h2>
        <p className="text-sm text-muted-foreground">System follows your device&apos;s setting.</p>
      </div>
      <div role="radiogroup" aria-label="Theme" className="grid max-w-md grid-cols-3 gap-2">
        {THEMES.map(({ id, name, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={theme === id}
            onClick={() => setTheme(id)}
            className={cn(
              "flex flex-col items-center gap-2 rounded-lg border px-3 py-4 text-sm font-medium transition-colors",
              theme === id ? "border-primary bg-primary/10 text-foreground" : "text-neu hover:bg-muted"
            )}
          >
            <Icon className="h-5 w-5" />
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
