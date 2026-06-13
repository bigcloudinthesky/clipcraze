import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(n: number | bigint): string {
  const num = typeof n === "bigint" ? Number(n) : n;
  if (num >= 1_000_000_000) return (num / 1_000_000_000).toFixed(1) + "B";
  if (num >= 1_000_000)     return (num / 1_000_000).toFixed(1) + "M";
  if (num >= 1_000)         return (num / 1_000).toFixed(1) + "K";
  return num.toString();
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", minimumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short", day: "numeric", year: "numeric",
  }).format(new Date(date));
}

export function getCategoryLabel(cat: string): string {
  const map: Record<string, string> = {
    GAMING: "Gaming", FILM: "Film", SPORTS: "Sports",
    BRAND_PRODUCT: "Brand & Product", PODCAST: "Podcast", OTHER: "Other",
  };
  return map[cat] ?? cat;
}

export function getPlatformLabel(p: string): string {
  const map: Record<string, string> = {
    TIKTOK: "TikTok", INSTAGRAM: "Instagram", YOUTUBE: "YouTube", X: "X",
  };
  return map[p] ?? p;
}

export function getCpmOptions() {
  return [0.5, 0.75, 1.0, 1.5, 1.75, 2.5, 2.75, 3.0];
}

export function getXPForLevel(level: number): number {
  const thresholds = [0, 1200, 3000, 6000, 12000];
  return thresholds[Math.min(level, thresholds.length - 1)] ?? 12000;
}
