import { create } from "zustand";

export interface UsageMeter {
  key: "invoicesCreated" | "emailsSent" | "aiFills";
  label: string;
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
  usage: { periodStart: string; resetsAt: string; metrics: UsageMeter[] };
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
}));
