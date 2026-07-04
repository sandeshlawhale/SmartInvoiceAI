import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount)
}

export function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(date))
}

export function formatPhoneNumber(phone?: string): string {
  if (!phone) return "";
  const trimmed = phone.trim();
  if (!trimmed) return "";
  
  // Remove spaces, hyphens, parentheses to clean it up for format checks
  const cleanPhone = trimmed.replace(/[\s\-\(\)]/g, "");
  
  // If it already starts with +91, keep the original trimmed format
  if (trimmed.startsWith("+91")) {
    return trimmed;
  }
  
  // If it starts with 91 followed by 10 digits
  if (cleanPhone.startsWith("91") && cleanPhone.length === 12) {
    return "+" + cleanPhone;
  }
  
  // Otherwise, prefix +91
  return `+91${trimmed}`;
}

