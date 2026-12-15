"use client";

import { useRef } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { readImage } from "@/lib/read-image";
import { cn } from "@/lib/utils";

interface SwitchRowProps {
  id: string;
  label: string;
  hint?: React.ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** A setting that is only on or off. */
export function SwitchRow({ id, label, hint, checked, onChange }: SwitchRowProps) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-4 py-2 max-lg:min-h-11">
      <div className="min-w-0 flex-1">
        <Label htmlFor={id} className="block cursor-pointer font-normal leading-5">
          {label}
        </Label>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      <Switch id={id} checked={checked} onChange={onChange} />
    </div>
  );
}

interface SwitchedTextProps {
  id: string;
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  shown: boolean;
  onShownChange: (shown: boolean) => void;
  placeholder?: string;
  hint?: React.ReactNode;
  maxLength?: number;
  multiline?: boolean;
}

/** A text on the invoice, with the switch that shows or hides it. */
export function SwitchedText({
  id,
  label,
  value,
  onValueChange,
  shown,
  onShownChange,
  placeholder,
  hint,
  maxLength,
  multiline,
}: SwitchedTextProps) {
  const Field = multiline ? Textarea : Input;
  return (
    <div className="space-y-2">
      <div className="flex min-h-[22px] items-center justify-between gap-4">
        <Label htmlFor={shown ? id : undefined}>{label}</Label>
        <Switch
          id={`${id}-shown`}
          aria-label={`Show ${label.toLowerCase()}`}
          checked={shown}
          onChange={onShownChange}
        />
      </div>
      {shown && (
        <>
          <Field
            id={id}
            value={value}
            maxLength={maxLength}
            onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
              onValueChange(e.target.value)
            }
            placeholder={placeholder}
            aria-describedby={hint ? `${id}-hint` : undefined}
          />
          {hint && (
            <p id={`${id}-hint`} className="text-xs text-muted-foreground">
              {hint}
            </p>
          )}
        </>
      )}
    </div>
  );
}

interface ImageFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
}

/** Picks, replaces or removes an image. The whole image is shown, uncropped. */
export function ImageField({ label, value, onChange, hint }: ImageFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets the same file be picked again
    if (!file) return;
    try {
      onChange(await readImage(file, 600, 300));
    } catch (error) {
      toast({
        title: `${label} not changed`,
        description: error instanceof Error ? error.message : "Choose another image.",
        variant: "destructive",
      });
    }
  };

  return (
    <div role="group" aria-label={label} className="min-w-0 space-y-2">
      <p className="text-[13px] font-medium leading-none">{label}</p>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        onChange={handleFile}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />
      {value ? (
        <>
          <div className="flex h-20 items-center justify-center rounded-lg border bg-white p-2">
            <img src={value} alt={`Your ${label.toLowerCase()}`} className="max-h-full max-w-full object-contain" />
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>
              Replace
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange("")}>
              Remove
            </Button>
          </div>
        </>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          aria-label={`Upload ${label.toLowerCase()}`}
          className="flex h-20 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-input text-[13px] font-medium text-muted-foreground transition-colors hover:border-primary hover:text-link focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Upload className="h-4 w-4" />
          Upload
        </button>
      )}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

interface LayoutPickerProps<T extends string> {
  title: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; sketch: React.ReactNode }[];
  /** Taller sketches, for whole pages */
  tall?: boolean;
}

/** Small sketches to choose a layout from. */
export function LayoutPicker<T extends string>({
  title,
  value,
  onChange,
  options,
  tall,
}: LayoutPickerProps<T>) {
  return (
    <div role="group" aria-label={title} className="space-y-2">
      <p className="text-[13px] font-medium leading-none">{title}</p>
      <div className="grid grid-cols-3 gap-2.5">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex min-w-0 flex-col gap-2 rounded-lg border p-2 text-left text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              value === option.value
                ? "border-primary ring-1 ring-primary"
                : "border-input hover:bg-muted/50"
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex w-full items-center justify-between gap-1 overflow-hidden rounded bg-muted font-normal leading-tight text-muted-foreground",
                tall ? "p-1.5" : "h-14 px-2 text-[10px] max-sm:flex-col max-sm:items-start max-sm:justify-center max-sm:gap-0"
              )}
            >
              {option.sketch}
            </span>
            <span className="leading-snug">{option.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
