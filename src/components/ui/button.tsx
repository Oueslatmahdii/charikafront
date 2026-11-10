import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "md" | "lg";

const base =
  "relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl font-medium " +
  "transition-all duration-300 ease-out select-none disabled:cursor-not-allowed disabled:opacity-55";

const variants: Record<Variant, string> = {
  // Gradient fill + a light sweep ("shine") on hover
  primary:
    "text-[#0b0717] bg-[linear-gradient(110deg,#c9c1ff_0%,#e98bf5_50%,#8ff3e1_100%)] " +
    "shadow-[0_8px_30px_-8px_rgb(185_176_255/0.6),inset_0_1px_0_rgb(255_255_255/0.6)] " +
    "hover:shadow-[0_12px_40px_-8px_rgb(233_139_245/0.7),inset_0_1px_0_rgb(255_255_255/0.6)] " +
    "hover:-translate-y-px active:translate-y-0",
  secondary: "glass text-zinc-100 hover:bg-white/[0.06] hover:text-white",
  ghost: "text-zinc-300 hover:text-white hover:bg-white/[0.05]",
  danger:
    "text-rose-100 bg-rose-500/10 border border-rose-400/25 hover:bg-rose-500/20 hover:border-rose-400/40",
};

const sizes: Record<Size, string> = {
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-[15px]",
};

function Shine({ variant }: { variant: Variant }) {
  if (variant !== "primary") return null;
  return (
    <span
      aria-hidden="true"
      className="group-hover/btn:animate-shine pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent opacity-0 group-hover/btn:opacity-100"
    />
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("size-4 animate-spin", className)}
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="3"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

type ButtonProps = ComponentProps<"button"> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "group/btn",
        base,
        variants[variant],
        sizes[size],
        className,
      )}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      <Shine variant={variant} />
      {loading ? <Spinner /> : icon}
      <span className="relative inline-flex items-center gap-2">
        {children}
      </span>
    </button>
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
};

export function ButtonLink({
  variant = "primary",
  size = "md",
  icon,
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={cn(
        "group/btn",
        base,
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      <Shine variant={variant} />
      <span className="relative inline-flex items-center gap-2">
        {children}
        {icon}
      </span>
    </Link>
  );
}
