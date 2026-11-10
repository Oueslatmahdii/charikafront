import { cn } from "@/lib/cn";

/**
 * Decorative animated background: three blurred "light" blobs drifting slowly,
 * a fading grid and film grain. Pure CSS (no JavaScript), pointer-events off,
 * hidden from screen readers, and frozen when the user prefers reduced motion.
 */
export function Aurora({
  className,
  intensity = "normal",
}: {
  className?: string;
  intensity?: "soft" | "normal";
}) {
  const strength = intensity === "soft" ? "opacity-50" : "opacity-90";
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        className,
      )}
    >
      <div className={cn("absolute inset-0", strength)}>
        <div className="animate-aurora-1 absolute -top-[25%] -left-[10%] h-[70%] w-[60%] rounded-full bg-[radial-gradient(closest-side,rgb(139_124_246/0.55),transparent)] blur-3xl" />
        <div className="animate-aurora-2 absolute top-[10%] -right-[15%] h-[65%] w-[55%] rounded-full bg-[radial-gradient(closest-side,rgb(233_139_245/0.35),transparent)] blur-3xl" />
        <div className="animate-aurora-3 absolute -bottom-[30%] left-[20%] h-[70%] w-[60%] rounded-full bg-[radial-gradient(closest-side,rgb(94_234_212/0.28),transparent)] blur-3xl" />
      </div>
      <div className="bg-grid absolute inset-0" />
      <div className="bg-noise absolute inset-0" />
    </div>
  );
}
