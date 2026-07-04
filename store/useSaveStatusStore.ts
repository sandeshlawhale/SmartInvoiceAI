import { create } from "zustand";

type SaveStatus = "idle" | "saving" | "saved" | "error";

interface SaveStatusStore {
  saveStatus: SaveStatus;
  setSaveStatus: (status: SaveStatus) => void;
}

export const useSaveStatusStore = create<SaveStatusStore>((set) => ({
  saveStatus: "idle",
  setSaveStatus: (status) => set({ saveStatus: status }),
}));
