"use client";

import { useId } from "react";

import { cn } from "@/lib/cn";

/**
 * The CharikaIA mark: an open orbit (the "C" of Charika — a company, شركة)
 * with a spark at its opening (the intelligence).
 */
export function LogoMark({ className }: { className?: string }) {
  // Unique ids: several logos on one page (one may be hidden) must not share gradients.
  const uid = useId().replace(/:/g, "");
  const orbit = `charika-orbit-${uid}`;
  const glow = `charika-glow-${uid}`;
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={cn("size-8", className)}
    >
      <defs>
        <linearGradient
          id={orbit}
          x1="4"
          y1="6"
          x2="36"
          y2="36"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#c9c1ff" />
          <stop offset="0.5" stopColor="#e98bf5" />
          <stop offset="1" stopColor="#5eead4" />
        </linearGradient>
        <radialGradient
          id={glow}
          cx="0"
          cy="0"
          r="1"
          gradientTransform="translate(30 10) scale(9)"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#5eead4" stopOpacity="0.55" />
          <stop offset="1" stopColor="#5eead4" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect
        x="0.5"
        y="0.5"
        width="39"
        height="39"
        rx="11.5"
        fill="#0d0f17"
        stroke="white"
        strokeOpacity="0.1"
      />
      <circle cx="30" cy="10" r="9" fill={`url(#${glow})`} />
      {/* Open orbit — a "C" */}
      <path
        d="M27.6 13.2A10 10 0 1 0 28.8 25.6"
        stroke={`url(#${orbit})`}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Spark */}
      <path
        d="M30 6.4l1.05 2.55L33.6 10l-2.55 1.05L30 13.6l-1.05-2.55L26.4 10l2.55-1.05L30 6.4z"
        fill="#eafffb"
      />
    </svg>
  );
}
