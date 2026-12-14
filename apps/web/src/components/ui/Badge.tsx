import type { ReactNode } from "react";

type BadgeVariant = "federal" | "estadual" | "municipal" | "teal" | "accent" | "neutral";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  federal: "bg-[var(--badge-fed-bg)] text-[var(--badge-fed-fg)]",
  estadual: "bg-[var(--badge-est-bg)] text-[var(--badge-est-fg)]",
  municipal: "bg-[var(--badge-mun-bg)] text-[var(--badge-mun-fg)]",
  teal: "bg-[var(--color-teal-light)] text-[var(--color-teal-dark)]",
  accent: "bg-[var(--color-accent-light)] text-[var(--badge-mun-fg)]",
  neutral: "bg-[var(--bg-surface-alt)] text-[var(--text-muted)]",
};

interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

export function Badge({ variant = "neutral", children, className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
