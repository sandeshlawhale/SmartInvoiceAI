"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSaveStatusStore } from "@/store/useSaveStatusStore";
import type { InvoiceDesign } from "@/lib/invoice-design";

const SAVE_DELAY_MS = 600;
const KEEPALIVE_LIMIT = 60_000; // browsers refuse larger requests from a closing page

/**
 * Loads an invoice design and saves changes to it automatically. Only the
 * changed settings are sent, and nothing is sent until the design has loaded.
 */
export function useInvoiceDesign(url: string) {
  const [design, setDesign] = useState<InvoiceDesign | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const setSaveStatus = useSaveStatusStore((state) => state.setSaveStatus);

  const pending = useRef<Partial<InvoiceDesign>>({});
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const currentUrl = useRef(url);
  const lastSave = useRef<Promise<void>>(Promise.resolve());

  const flush = useCallback(
    (closing = false) => {
      clearTimeout(timer.current);
      const changes = pending.current;
      if (Object.keys(changes).length === 0) return;
      pending.current = {};

      const body = JSON.stringify(changes);
      const send = async () => {
        try {
          const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
            keepalive: closing && body.length < KEEPALIVE_LIMIT,
          });
          if (!response.ok) throw new Error(`Status ${response.status}`);
          setSaveStatus(Object.keys(pending.current).length > 0 ? "saving" : "saved");
        } catch (error) {
          console.error("Error saving the invoice design:", error);
          // Sent again with the next change, unless another design is open by now
          if (currentUrl.current === url) pending.current = { ...changes, ...pending.current };
          setSaveStatus("error");
        }
      };
      // One after the other, so an older change can't overwrite a newer one
      if (closing) void send();
      else lastSave.current = lastSave.current.then(send);
    },
    [url, setSaveStatus]
  );

  useEffect(() => {
    let outdated = false;
    currentUrl.current = url;
    setDesign(null);
    setFailed(false);
    setSaveStatus("idle");
    lastSave.current
      .then(() => fetch(url))
      .then((response) => {
        if (!response.ok) throw new Error(`Status ${response.status}`);
        return response.json();
      })
      .then((data) => !outdated && setDesign(data))
      .catch((error) => {
        console.error("Error loading the invoice design:", error);
        if (!outdated) setFailed(true);
      });
    return () => {
      outdated = true;
    };
  }, [url, attempt, setSaveStatus]);

  // Save what is still waiting when the user leaves the page
  useEffect(() => {
    const onHide = () => flush(true);
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      flush();
      pending.current = {};
    };
  }, [flush]);

  const change = useCallback(
    (changes: Partial<InvoiceDesign>) => {
      setDesign((prev) => prev && { ...prev, ...changes });
      pending.current = { ...pending.current, ...changes };
      setSaveStatus("saving");
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, SAVE_DELAY_MS);
    },
    [flush, setSaveStatus]
  );

  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  return { design, failed, retry, change };
}
