import { create } from "zustand";

export interface UsageMeter {
  key: "invoicesCreated" | "emailsSent" | "aiFills";
  label: string;
  /** For sentences: "invoices", "emails" */
  noun: string;
  used: number;
  /** null is unlimited */
  limit: number | null;
}

export interface Account {
  name: string;
  email: string;
  signIn: "google" | "password" | "both";
  createdAt: string;
  isAdmin: boolean;
  plan: { name: string; price: number; interval: "month" | "year"; isPublic: boolean };
  billing: {
    source: "pass" | "assigned" | "default" | "admin";
    /** The paid plan running now */
    pass: { startsAt: string; endsAt: string } | null;
    canBuy: boolean;
  };
  /** kind "pass": counted from the purchase to the end of a paid plan; "month": a calendar month */
  usage: { kind: "pass" | "month"; periodStart: string; resetsAt: string; metrics: UsageMeter[] };
}

/** What the server says when a plan limit stops an action */
export interface LimitReached {
  error: string;
  code: "LIMIT_REACHED";
  metric: UsageMeter["key"];
  label: string;
  noun: string;
  used: number;
  limit: number;
  planName: string;
  resetsAt: string;
  period: "pass" | "month";
}

export type SettingsSection = "usage" | "account" | "appearance";

interface AccountStore {
  account: Account | null;
  loadedAt: number;
  /** Loads the account, or reuses one loaded in the last minute unless forced */
  load: (force?: boolean) => Promise<void>;

  settingsOpen: boolean;
  section: SettingsSection;
  openSettings: (section: SettingsSection) => void;
  setSection: (section: SettingsSection) => void;
  closeSettings: () => void;

  limitReached: LimitReached | null;
  showLimit: (limit: LimitReached) => void;
  closeLimit: () => void;
}

const FRESH_MS = 60_000;
let pending: Promise<void> | null = null;

export const useAccountStore = create<AccountStore>((set, get) => ({
  account: null,
  loadedAt: 0,
  load: (force = false) => {
    if (!force && Date.now() - get().loadedAt < FRESH_MS) return Promise.resolve();
    // One request at a time, however many parts of the page ask
    pending ??= fetch("/api/account")
      .then((response) => (response.ok ? response.json() : null))
      .then((account: Account | null) => {
        if (account) set({ account, loadedAt: Date.now() });
      })
      .catch((error) => console.error("Could not load the account:", error))
      .finally(() => {
        pending = null;
      });
    return pending;
  },

  settingsOpen: false,
  section: "usage",
  openSettings: (section) => {
    set({ settingsOpen: true, section });
    // The numbers may have changed since the sidebar loaded them
    get().load(true);
  },
  setSection: (section) => set({ section }),
  closeSettings: () => set({ settingsOpen: false }),

  limitReached: null,
  showLimit: (limitReached) => {
    set({ limitReached });
    // The usage numbers are out of date now
    get().load(true);
  },
  closeLimit: () => set({ limitReached: null }),
}));

/**
 * Opens the limit window when a response says a plan limit stopped the
 * action, and returns true. Use it before the usual error handling:
 *   if (await showIfLimitReached(response)) return;
 */
export async function showIfLimitReached(response: Response) {
  if (response.status !== 402) return false;
  const data = await response.clone().json().catch(() => null);
  if (data?.code !== "LIMIT_REACHED") return false;
  useAccountStore.getState().showLimit(data as LimitReached);
  return true;
}
