import type { ReactNode } from "react";

export function AuthHeader({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: ReactNode;
  subtitle: ReactNode;
}) {
  return (
    <header className="animate-in mb-8">
      <p className="text-iris-soft/80 mb-3 text-xs font-medium tracking-[0.22em] uppercase">
        {eyebrow}
      </p>
      <h1 className="font-display text-[2.6rem] leading-[1.05] tracking-tight text-white">
        {title}
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-zinc-400">
        {subtitle}
      </p>
    </header>
  );
}

/** Placeholder shown while a form waits for request data (URL parameters). */
export function FormSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div className="space-y-5" aria-hidden="true">
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="space-y-2">
          <div className="h-3.5 w-24 animate-pulse rounded bg-white/[0.06]" />
          <div className="h-12 animate-pulse rounded-xl bg-white/[0.04]" />
        </div>
      ))}
      <div className="h-12 animate-pulse rounded-xl bg-white/[0.06]" />
    </div>
  );
}
