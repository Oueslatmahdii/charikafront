"use client";

/**
 * Shown when a page crashes (e.g. the backend is down while loading data).
 * The technical details stay in the server logs; the user gets a way out.
 */

import { RotateCcw } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="grid min-h-[70dvh] place-items-center px-5">
      <div className="glass max-w-md rounded-3xl p-8 text-center">
        <p className="font-display text-aurora text-5xl">Hmm.</p>
        <h1 className="mt-4 text-xl font-medium text-white">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          We couldn&apos;t load this page. If the problem continues, the server
          may be unavailable.
        </p>
        {error.digest && (
          <p className="mt-3 font-mono text-[11px] text-zinc-600">
            Reference: {error.digest}
          </p>
        )}
        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={reset} icon={<RotateCcw className="size-4" />}>
            Try again
          </Button>
          <Link
            href="/"
            className="inline-flex h-10 items-center px-4 text-sm text-zinc-400 hover:text-white"
          >
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
