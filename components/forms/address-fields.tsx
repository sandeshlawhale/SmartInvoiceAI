"use client";

import { TextField } from "@/components/forms/text-field";
import { GST_STATE_LIST } from "@/lib/gst";

interface Address {
  address: string;
  city: string;
  state: string;
  pincode: string;
}

interface AddressFieldsProps {
  value: Address;
  onChange: (changes: Partial<Address>) => void;
}

const STATE_NAMES = GST_STATE_LIST.map(({ name }) => name);

export function AddressFields({ value, onChange }: AddressFieldsProps) {
  return (
    <>
      <TextField
        label="Address"
        value={value.address}
        onChange={(address) => onChange({ address })}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <TextField label="City" value={value.city} onChange={(city) => onChange({ city })} />
        <TextField
          label="State"
          value={value.state}
          onChange={(state) => onChange({ state })}
          suggestions={STATE_NAMES}
        />
        <TextField
          label="Pincode"
          inputMode="numeric"
          maxLength={6}
          value={value.pincode}
          onChange={(pincode) => onChange({ pincode })}
        />
      </div>
    </>
  );
}
