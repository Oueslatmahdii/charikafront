import Link from "next/link";

import { cn } from "@/lib/cn";

import { LogoMark } from "./logo-mark";

export { LogoMark };

export function Logo({
  href = "/",
  className,
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("group inline-flex items-center gap-2.5", className)}
      aria-label="CharikaIA home"
    >
      <LogoMark className="transition-transform duration-500 ease-out group-hover:rotate-[-8deg]" />
      <span className="text-[17px] font-semibold tracking-tight text-white">
        Charika<span className="text-aurora">IA</span>
      </span>
    </Link>
  );
}
