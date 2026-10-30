"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";
import type { EconomyActionResult } from "@/app/actions/economy";

const VARIANTS = {
  primary: "btn btn-primary",
  outline: "btn btn-outline",
  ghost: "btn btn-ghost",
  danger: "btn btn-danger",
} as const;

export function SubmitButton({
  children,
  variant = "primary",
  className,
  disabled,
}: {
  children: ReactNode;
  variant?: keyof typeof VARIANTS;
  className?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={cn(VARIANTS[variant], className)} disabled={pending || disabled}>
      {pending ? "処理中..." : children}
    </button>
  );
}

export function FormMessage({ state }: { state: EconomyActionResult }) {
  if (state.error) {
    return (
      <p className="text-[12px] break-words" style={{ color: "var(--danger)" }} role="alert">
        {state.error}
      </p>
    );
  }
  if (state.ok && state.message) {
    return (
      <p className="text-[12px] break-words" style={{ color: "var(--good)" }} role="status">
        {state.message}
      </p>
    );
  }
  return null;
}
