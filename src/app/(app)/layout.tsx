import type { ReactNode } from "react";
import { Suspense } from "react";

import { NavLinks } from "@/components/app/nav-links";
import { NotificationBell } from "@/components/app/notification-bell";
import { VerifyEmailBanner } from "@/components/app/verify-email-banner";
import {
  OrgSwitcher,
  OrgSwitcherSkeleton,
} from "@/components/app/org-switcher";
import {
  UserBadge,
  UserCard,
  UserCardSkeleton,
} from "@/components/app/user-card";
import { Aurora } from "@/components/brand/aurora";
import { Logo } from "@/components/brand/logo";

/**
 * Shell for signed-in pages. The frame (logo, navigation) is static and shows
 * instantly; only the parts that need the user stream in behind <Suspense>.
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-dvh lg:grid lg:grid-cols-[272px_1fr]">
      {/* Sidebar (desktop) */}
      <div className="bg-ink-raised/60 relative z-30 hidden border-r border-white/[0.06] lg:block">
        <aside className="sticky top-0 flex h-dvh flex-col px-5 py-6">
          <div className="flex items-center justify-between">
            <Logo href="/dashboard" className="px-1" />
            <NotificationBell />
          </div>
          <div className="mt-8">
            <Suspense fallback={<OrgSwitcherSkeleton />}>
              <OrgSwitcher />
            </Suspense>
          </div>
          <div className="mt-6 flex-1">
            <NavLinks />
          </div>
          <Suspense fallback={<UserCardSkeleton />}>
            <UserCard />
          </Suspense>
        </aside>
      </div>

      <div className="relative min-w-0">
        <Aurora intensity="soft" className="fixed lg:left-[272px]" />

        {/* Top bar (mobile) */}
        <header className="bg-ink/70 sticky top-0 z-20 border-b border-white/[0.06] backdrop-blur-xl lg:hidden">
          <div className="flex items-center justify-between px-5 py-3">
            <Logo href="/dashboard" />
            <div className="flex items-center gap-2">
              <NotificationBell align="right" />
              <Suspense
                fallback={<span className="size-8 rounded-full bg-white/5" />}
              >
                <UserBadge />
              </Suspense>
            </div>
          </div>
          <div className="px-5 pb-2">
            <Suspense fallback={<OrgSwitcherSkeleton />}>
              <OrgSwitcher />
            </Suspense>
          </div>
          <div className="px-3 pb-2">
            <NavLinks orientation="horizontal" />
          </div>
        </header>

        <main className="relative mx-auto w-full max-w-5xl px-5 py-10 sm:px-8 lg:px-12 lg:py-14">
          <Suspense fallback={null}>
            <VerifyEmailBanner />
          </Suspense>
          {children}
        </main>
      </div>
    </div>
  );
}
