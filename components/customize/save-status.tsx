"use client";

import { useEffect } from "react";
import { Check } from "lucide-react";
import { useSaveStatusStore } from "@/store/useSaveStatusStore";

/**
 * Says whether the design is saved. It takes no room and stays at the top
 * right of its column while the settings scroll. "Saved" goes away by itself.
 */
export function SaveStatus() {
  const { saveStatus, setSaveStatus } = useSaveStatusStore();

  useEffect(() => {
    if (saveStatus !== "saved") return;
    const timer = setTimeout(() => setSaveStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [saveStatus, setSaveStatus]);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none sticky top-5 z-20 flex h-0 justify-end text-[13px] text-muted-foreground"
    >
      {saveStatus !== "idle" && (
        <span className="flex h-8 items-center gap-1.5 rounded-full border bg-card px-3 shadow-sm">
          {saveStatus === "saving" && "Saving..."}
          {saveStatus === "saved" && (
            <>
              <Check className="h-4 w-4 text-ok" /> Saved
            </>
          )}
          {saveStatus === "error" && <span className="text-bad">Not saved</span>}
        </span>
      )}
    </div>
  );
}
