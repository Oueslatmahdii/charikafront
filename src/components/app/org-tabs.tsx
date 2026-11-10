"use client";

import {
  CreditCard,
  History,
  FileText,
  LayoutDashboard,
  Settings,
  Users,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/cn";

export function OrgTabs({
  organizationId,
  showBilling = false,
  showActivity = false,
}: {
  organizationId: string;
  showBilling?: boolean;
  showActivity?: boolean;
}) {
  const pathname = usePathname();
  const base = `/organizations/${organizationId}`;
  const tabs = [
    { href: base, label: "Overview", icon: LayoutDashboard },
    { href: `${base}/assistant`, label: "Assistant", icon: Sparkles },
    { href: `${base}/documents`, label: "Documents", icon: FileText },
    { href: `${base}/team`, label: "Team", icon: Users },
    ...(showBilling
      ? [{ href: `${base}/billing`, label: "Billing", icon: CreditCard }]
      : []),
    ...(showActivity
      ? [{ href: `${base}/activity`, label: "Activity", icon: History }]
      : []),
    { href: `${base}/settings`, label: "Settings", icon: Settings },
  ];

  return (
    <nav
      aria-label="Organization"
      className="flex gap-1 overflow-x-auto border-b border-white/[0.06]"
    >
      {tabs.map(({ href, label, icon: Icon }) => {
        const active =
          href === base
            ? pathname === base
            : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative -mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 pt-1 pb-3 text-sm transition-colors",
              active
                ? "border-iris-soft text-white"
                : "border-transparent text-zinc-400 hover:text-zinc-100",
            )}
          >
            <Icon className="size-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
