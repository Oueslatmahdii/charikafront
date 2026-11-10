import { cn } from "@/lib/cn";

/** Live backend status from GET /api/v1/health/ready (rendered on the server). */
export async function ApiStatus() {
  let ok = false;
  try {
    const response = await fetch(`${process.env.API_URL}/health/ready`, {
      cache: "no-store",
      signal: AbortSignal.timeout(3_000),
    });
    ok = response.ok;
  } catch {
    ok = false;
  }
  return (
    <StatusPill
      ok={ok}
      label={ok ? "All systems operational" : "API offline — start the backend"}
    />
  );
}

export function StatusPill({
  ok,
  label,
}: {
  ok: boolean | null;
  label: string;
}) {
  return (
    <span className="glass inline-flex items-center gap-2.5 rounded-full py-1.5 pr-4 pl-3 text-xs text-zinc-300">
      <span
        className={cn(
          "size-2 rounded-full",
          ok === null && "bg-zinc-500",
          ok === true && "animate-pulse-ring bg-mint",
          ok === false && "bg-amber",
        )}
      />
      {label}
    </span>
  );
}
