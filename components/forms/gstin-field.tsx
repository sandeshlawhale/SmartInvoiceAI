"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/forms/text-field";
import { GST_STATES, isValidGstin, stateCodeFromGstin } from "@/lib/gst";

export interface GstinDetails {
  name?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  /** Part of every GSTIN */
  pan: string;
}

interface GstinFieldProps {
  value: string;
  onChange: (gstin: string) => void;
  /**
   * Called with what is known about the GSTIN. Automatic fills pass
   * replace = false, so they must not overwrite what the user typed.
   */
  onDetails: (details: GstinDetails, replace: boolean) => void;
}

/**
 * GSTIN input. A complete GSTIN fills in the state (and PAN) by itself; the
 * name and address come from the GST lookup, when that is set up.
 */
export function GstinField({ value, onChange, onDetails }: GstinFieldProps) {
  const [message, setMessage] = useState("");
  const [found, setFound] = useState<GstinDetails | null>(null);
  const latest = useRef("");

  const handleChange = async (input: string) => {
    const gstin = input.toUpperCase().replace(/\s/g, "");
    latest.current = gstin;
    onChange(gstin);
    setFound(null);
    setMessage("");

    if (gstin.length < 15) return;
    if (!isValidGstin(gstin)) {
      setMessage("This doesn't look like a valid GSTIN. Please check it for typing mistakes.");
      return;
    }

    const basics: GstinDetails = {
      state: GST_STATES[stateCodeFromGstin(gstin) || ""],
      pan: gstin.slice(2, 12),
    };
    onDetails(basics, false);
    setMessage("Looking up the name and address...");

    try {
      const response = await fetch(`/api/gstin/${gstin}`);
      const data = await response.json();
      if (latest.current !== gstin) return; // the user has typed another one since
      if (!response.ok) {
        setMessage(`State filled in from the GSTIN. ${data.error || "Please type the address."}`);
        return;
      }
      const details: GstinDetails = { ...basics, ...data.details, state: basics.state };
      onDetails(details, false);
      setFound(details);
      setMessage(
        `Found ${details.name || gstin}.` +
          (data.status && data.status !== "Active"
            ? ` Careful: this GST registration is ${String(data.status).toLowerCase()}.`
            : "")
      );
    } catch {
      if (latest.current === gstin) {
        setMessage("State filled in from the GSTIN. The lookup failed, so please type the address.");
      }
    }
  };

  return (
    <div className="space-y-1">
      <TextField
        label="GSTIN"
        value={value}
        onChange={handleChange}
        maxLength={15}
        placeholder="15 characters, e.g. 27AAPFU0939F1ZV"
      />
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground" aria-live="polite">
        {message || "Enter this first: it fills in the other details. Leave empty if not registered."}
        {found && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-6 px-2 text-xs"
            onClick={() => onDetails(found, true)}
          >
            Replace all with GST details
          </Button>
        )}
      </div>
    </div>
  );
}
