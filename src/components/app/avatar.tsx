import { cn } from "@/lib/cn";

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters =
    parts.length > 1
      ? parts[0][0] + parts.at(-1)![0]
      : (parts[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

/** Initials on an aurora gradient, with a soft ring. */
export function Avatar({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: "sm" | "md" | "xl";
  className?: string;
}) {
  const sizes = {
    sm: "size-8 text-xs",
    md: "size-10 text-sm",
    xl: "size-20 text-2xl",
  };
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-full font-semibold text-[#120b24]",
        "ring-offset-ink bg-[conic-gradient(from_210deg,#c9c1ff,#e98bf5,#8ff3e1,#c9c1ff)] ring-2 ring-white/10 ring-offset-2",
        sizes[size],
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
