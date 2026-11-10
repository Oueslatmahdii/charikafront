"use client";

import { useActionState, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/cn";
import { initialFormState, type FormState } from "@/lib/types";

import { Spinner } from "./button";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "menu" | "menu-danger";

const variants: Record<Variant, string> = {
  primary:
    "h-9 rounded-lg px-3.5 text-[13px] text-[#0b0717] bg-[linear-gradient(110deg,#c9c1ff_0%,#e98bf5_50%,#8ff3e1_100%)] hover:brightness-110",
  secondary:
    "h-8 rounded-lg px-3 text-[13px] border border-white/10 bg-white/[0.03] text-zinc-200 hover:bg-white/[0.07] hover:text-white",
  ghost:
    "h-8 rounded-lg px-3 text-[13px] text-zinc-400 hover:bg-white/[0.05] hover:text-white",
  danger:
    "h-8 rounded-lg px-3 text-[13px] border border-rose-400/25 bg-rose-500/10 text-rose-100 hover:bg-rose-500/20",
  menu: "w-full rounded-lg px-2.5 py-2 text-left text-sm text-zinc-200 hover:bg-white/[0.06] hover:text-white",
  "menu-danger":
    "w-full rounded-lg px-2.5 py-2 text-left text-sm text-rose-200 hover:bg-rose-500/10",
};

/**
 * A one-click Server Action with: pending state, inline error, and optional
 * two-step confirmation ("Remove" → "Click again to confirm").
 *
 * `action` is a Server Action with its arguments already bound on the server,
 * e.g. `removeMember.bind(null, orgId, memberId)`.
 */
export function ActionButton({
  action,
  children,
  pendingLabel,
  confirmLabel,
  variant = "secondary",
  icon,
  className,
  onSuccess,
}: {
  action: () => Promise<FormState>;
  children: ReactNode;
  pendingLabel?: string;
  /** If set, the first click arms the button and shows this label. */
  confirmLabel?: string;
  variant?: Variant;
  icon?: ReactNode;
  className?: string;
  onSuccess?: () => void;
}) {
  const [state, formAction, pending] = useActionState(async () => {
    const result = await action();
    if (result.status === "success") onSuccess?.();
    return result;
  }, initialFormState);
  const [armed, setArmed] = useState(false);
  const disarmTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const arm = () => {
    setArmed(true);
    clearTimeout(disarmTimer.current);
    disarmTimer.current = setTimeout(() => setArmed(false), 4000);
  };

  const needsConfirm = Boolean(confirmLabel) && !armed;
  const buttonClass = cn(
    "inline-flex items-center gap-2 font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60",
    variants[variant],
    armed && "ring-1 ring-rose-400/50",
    className,
  );

  return (
    <form
      action={formAction}
      className={cn(variant.startsWith("menu") && "w-full")}
    >
      {needsConfirm ? (
        // A SEPARATE element (different key), not the same button switching
        // type: the browser decides "submit or not" after the click handler
        // ran, so a button that became type=submit during its own click
        // would submit immediately and skip the confirmation.
        <button key="arm" type="button" onClick={arm} className={buttonClass}>
          {icon}
          <span>{children}</span>
        </button>
      ) : (
        <button
          key="submit"
          type="submit"
          disabled={pending}
          aria-busy={pending || undefined}
          // Keyboard users keep their place when the confirm button appears.
          autoFocus={armed}
          className={buttonClass}
        >
          {pending ? <Spinner className="size-3.5" /> : icon}
          <span>
            {pending
              ? (pendingLabel ?? children)
              : armed
                ? confirmLabel
                : children}
          </span>
        </button>
      )}
      {state.status === "error" && state.message && (
        <p role="alert" className="mt-1.5 max-w-xs text-[12px] text-rose-300">
          {state.message}
        </p>
      )}
    </form>
  );
}
