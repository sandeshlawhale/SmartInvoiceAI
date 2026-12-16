import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import type { Currency } from "@/lib/currency"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** 2500 as "₹2,500.00" or "$2,500.00". Lakhs and crores are only used for rupees. */
export function formatCurrency(amount: number, currency: Currency = "INR", maxDigits = 2): string {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: maxDigits,
  }).format(amount)
}

/** The price of one unit. Small converted prices have up to four decimals. */
export const formatPrice = (price: number, currency?: Currency) => formatCurrency(price, currency, 4)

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

