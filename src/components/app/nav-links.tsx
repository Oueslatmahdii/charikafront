"use client";

import { Building2, LayoutDashboard, UserRoundCog } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { cn } from "@/lib/cn";

const live = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/organizations", label: "Organizations", icon: Building2 },
  { href: "/account", label: "Account", icon: UserRoundCog },
] as const;

type Orientation = "vertical" | "horizontal";

/**
 * In a dynamic route (/organizations/[id]) the pathname is only known at
 * request time, so the version that highlights the active link streams in
 * behind <Suspense>; until then the same links render without a highlight.
 */
export function NavLinks({
  orientation = "vertical",
}: {
  orientation?: Orientation;
}) {
  return (
    <Suspense
      fallback={<NavLinksView orientation={orientation} pathname={null} />}
    >
      <ActiveNavLinks orientation={orientation} />
    </Suspense>
  );
}

function ActiveNavLinks({ orientation }: { orientation: Orientation }) {
  return <NavLinksView orientation={orientation} pathname={usePathname()} />;
}

function NavLinksView({
  orientation,
  pathname,
}: {
  orientation: Orientation;
  pathname: string | null;
}) {
  const vertical = orientation === "vertical";

  return (
    <nav
      aria-label="Main"
      className={cn(vertical ? "space-y-1" : "flex gap-1 overflow-x-auto")}
    >
      {live.map(({ href, label, icon: Icon }) => {
        const active =
          pathname !== null &&
          (pathname === href || pathname.startsWith(`${href}/`));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
              active
                ? "bg-white/[0.07] text-white"
                : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100",
            )}
          >
            {active && vertical && (
              <span
                aria-hidden="true"
                className="from-iris-soft via-orchid to-mint absolute top-2 bottom-2 -left-3 w-[3px] rounded-full bg-gradient-to-b"
              />
            )}
            <Icon
              className={cn(
                "size-[18px]",
                active
                  ? "text-iris-soft"
                  : "text-zinc-500 group-hover:text-zinc-300",
              )}
            />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
