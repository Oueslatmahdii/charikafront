import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/cn";

export const inputClass =
  "peer h-12 w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 text-[15px] text-white " +
  "placeholder:text-zinc-500 shadow-[inset_0_1px_0_rgb(255_255_255/0.03)] outline-none " +
  "transition-[border-color,box-shadow,background-color] duration-200 " +
  "hover:border-white/20 focus:border-iris/70 focus:bg-white/[0.05] " +
  "focus:shadow-[0_0_0_4px_rgb(139_124_246/0.18),inset_0_1px_0_rgb(255_255_255/0.03)] " +
  "aria-invalid:border-rose/60 aria-invalid:focus:shadow-[0_0_0_4px_rgb(251_113_133/0.15)] " +
  "disabled:opacity-60 read-only:text-zinc-400 read-only:focus:shadow-none";

type FieldProps = {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  /** Something on the right of the label, e.g. a "Forgot?" link. */
  aside?: ReactNode;
  icon?: ReactNode;
  children?: ReactNode;
} & Omit<ComponentProps<"input">, "id" | "children">;

/**
 * Label + input + error message, wired for screen readers:
 * aria-invalid marks the error, aria-describedby links the message.
 */
export function Field({
  id,
  label,
  error,
  hint,
  aside,
  icon,
  children,
  className,
  ...inputProps
}: FieldProps) {
  const describedBy =
    [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") ||
    undefined;
  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label
          htmlFor={id}
          className="text-[13px] font-medium tracking-wide text-zinc-300"
        >
          {label}
        </label>
        {aside}
      </div>
      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-zinc-500 [&_svg]:size-[18px]">
            {icon}
          </span>
        )}
        {children ?? (
          <input
            id={id}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={cn(inputClass, icon ? "pl-11" : undefined)}
            {...inputProps}
          />
        )}
      </div>
      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-[13px] text-rose-300"
        >
          {error}
        </p>
      ) : hint ? (
        <div id={`${id}-hint`} className="text-[13px] text-zinc-500">
          {hint}
        </div>
      ) : null}
    </div>
  );
}
