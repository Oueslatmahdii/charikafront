import { cn } from "@/lib/cn";
import { organizationGradient } from "@/lib/organizations";

import { initials } from "./avatar";

const sizes = {
  xs: "size-6 rounded-md text-[10px]",
  sm: "size-8 rounded-lg text-xs",
  md: "size-11 rounded-xl text-sm",
  lg: "size-16 rounded-2xl text-xl",
  xl: "size-20 rounded-[22px] text-2xl",
} as const;

/**
 * An organization's "logo" until real logos exist: its initials on an aurora
 * gradient chosen from its id — the same organization always gets the same colors.
 */
export function OrgMonogram({
  seed,
  name,
  size = "md",
  className,
}: {
  /** Usually the organization id; any stable string. */
  seed: string;
  name: string;
  size?: keyof typeof sizes;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden bg-gradient-to-br font-semibold text-[#120b24]",
        "shadow-[inset_0_1px_0_rgb(255_255_255/0.55),0_8px_24px_-10px_rgb(185_176_255/0.6)] ring-1 ring-white/15",
        organizationGradient(seed),
        sizes[size],
        className,
      )}
    >
      {/* soft glare in the top-left corner */}
      <span className="absolute -top-1/2 -left-1/2 size-full rounded-full bg-white/35 blur-md" />
      <span className="relative">{initials(name || "?")}</span>
    </span>
  );
}
