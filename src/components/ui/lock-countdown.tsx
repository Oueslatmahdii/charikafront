"use client";

import { Timer } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { formatDuration } from "@/lib/errors";

/**
 * Shown when the backend answers 429 account_locked with a Retry-After header.
 * Counts down, then tells the parent the lock is over.
 */
export function LockCountdown({
  seconds,
  onDone,
}: {
  seconds: number;
  onDone?: () => void;
}) {
  const [left, setLeft] = useState(seconds);
  // Keep the latest callback without restarting the timer on every render.
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const endsAt = Date.now() + seconds * 1000;
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
      setLeft(remaining);
      if (remaining === 0) {
        clearInterval(timer);
        onDoneRef.current?.();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [seconds]);

  const progress = Math.max(0, Math.min(1, left / seconds));
  return (
    <div
      className="animate-in border-amber/25 bg-amber/[0.07] overflow-hidden rounded-xl border text-amber-50"
      role="status"
    >
      <div className="flex items-center gap-3 px-4 py-3 text-sm">
        <Timer className="text-amber size-[18px] shrink-0" />
        <p>
          Too many failed attempts. For your security, try again in{" "}
          <span className="font-mono font-medium text-white tabular-nums">
            {formatDuration(left)}
          </span>
          .
        </p>
      </div>
      <div className="h-0.5 bg-white/5">
        <div
          className="bg-amber/70 h-full transition-[width] duration-1000 ease-linear"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
    </div>
  );
}
