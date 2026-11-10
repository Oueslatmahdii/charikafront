import {
  ArrowUpRight,
  Building2,
  Plus,
  CalendarDays,
  Check,
  Clock3,
  FileText,
  Fingerprint,
  RefreshCcw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserRoundCheck,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { Greeting } from "@/components/app/greeting";
import { LocalTime } from "@/components/app/local-time";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button";
import { InvitationInbox } from "@/components/app/invitation-inbox";
import { OrgMonogram } from "@/components/app/org-monogram";
import { RoleBadge } from "@/components/app/role-badge";
import { cn, delay } from "@/lib/cn";
import { getCurrentUser, getMyOrganizations } from "@/lib/dal";

export const metadata: Metadata = { title: "Overview" };

export default function DashboardPage({
  searchParams,
}: PageProps<"/dashboard">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  );
}

async function Dashboard({
  searchParams,
}: {
  searchParams: PageProps<"/dashboard">["searchParams"];
}) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
  const firstName = user.full_name.split(/\s+/)[0];

  return (
    <div className="space-y-10">
      <header className="animate-in">
        <p className="text-iris-soft/80 mb-3 text-xs font-medium tracking-[0.22em] uppercase">
          Overview
        </p>
        <h1 className="font-display text-[clamp(2.4rem,5vw,3.6rem)] leading-[1.02] tracking-tight text-white">
          <Greeting firstName={firstName} />
        </h1>
        <p className="mt-3 max-w-xl text-[15px] text-zinc-400">
          Your account is secured. Pick a workspace, or create one for your
          company.
        </p>
      </header>

      <InvitationInbox />

      {params.welcome !== undefined && (
        <Alert tone="success" title="Welcome to CharikaIA 🎉">
          Your account is ready. Next step: create an organization for your
          company.
        </Alert>
      )}

      {/* Stats */}
      <section
        className="grid gap-4 sm:grid-cols-3"
        aria-label="Account summary"
      >
        <StatCard index={0} icon={<UserRoundCheck />} label="Account status">
          <span className="inline-flex items-center gap-2 capitalize">
            <span className="animate-pulse-ring bg-mint size-2 rounded-full" />
            {user.status}
          </span>
        </StatCard>
        <StatCard index={1} icon={<CalendarDays />} label="Member since">
          <LocalTime iso={user.created_at} mode="date" />
        </StatCard>
        <StatCard index={2} icon={<Clock3 />} label="Last sign-in">
          {user.last_login_at ? (
            <LocalTime iso={user.last_login_at} mode="relative" />
          ) : (
            "—"
          )}
        </StatCard>
      </section>

      <WorkspacesPanel />

      <div className="grid gap-4 lg:grid-cols-5">
        <SecurityPanel />
        <RoadmapPanel />
      </div>
    </div>
  );
}

/** Up to 3 organizations + a way to create one. */
async function WorkspacesPanel() {
  const organizations = await getMyOrganizations();
  const shown = organizations.slice(0, 3);

  return (
    <section
      className="glass animate-in rounded-3xl p-6"
      style={delay(320)}
      aria-labelledby="workspaces-title"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="workspaces-title" className="text-lg font-medium text-white">
            Your organizations
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            {organizations.length
              ? `You're a member of ${organizations.length} organization${organizations.length === 1 ? "" : "s"}.`
              : "You don't belong to any organization yet."}
          </p>
        </div>
        <ButtonLink
          href={organizations.length ? "/organizations" : "/organizations/new"}
          variant={organizations.length ? "secondary" : "primary"}
          icon={
            organizations.length ? (
              <ArrowUpRight className="size-4" />
            ) : (
              <Plus className="size-4" />
            )
          }
        >
          {organizations.length ? "View all" : "Create organization"}
        </ButtonLink>
      </div>
      {shown.length > 0 && (
        <ul className="mt-6 grid gap-3 sm:grid-cols-3">
          {shown.map((org) => (
            <li key={org.id}>
              <Link
                href={`/organizations/${org.id}`}
                className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3 transition-colors hover:border-white/15 hover:bg-white/[0.05]"
              >
                <OrgMonogram seed={org.id} name={org.name} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-white">
                    {org.name}
                  </span>
                  <RoleBadge role={org.role} className="mt-1" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function StatCard({
  icon,
  label,
  children,
  index,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
  index: number;
}) {
  return (
    <div
      className="glass animate-in group rounded-2xl p-5 transition-transform duration-500 hover:-translate-y-0.5"
      style={delay(120 + index * 80)}
    >
      <div className="flex items-center gap-2 text-[13px] text-zinc-400">
        <span className="text-iris-soft [&_svg]:size-4">{icon}</span>
        {label}
      </div>
      <p className="mt-3 text-xl font-medium tracking-tight text-white">
        {children}
      </p>
    </div>
  );
}

const securityItems = [
  {
    done: true,
    icon: Fingerprint,
    title: "Password hashed with Argon2id",
    text: "The industry's recommended algorithm. Never stored in plain text.",
  },
  {
    done: true,
    icon: RefreshCcw,
    title: "Rotating sessions",
    text: "Session keys renew automatically; a stolen one is detected and revoked.",
  },
  {
    done: true,
    icon: ShieldCheck,
    title: "Brute-force protection",
    text: "5 wrong passwords lock sign-in for 15 minutes.",
  },
  {
    done: false,
    icon: Smartphone,
    title: "Two-factor authentication",
    text: "A second step at sign-in. Coming in a later release.",
  },
];

function SecurityPanel() {
  return (
    <section
      className="glass animate-in rounded-3xl p-6 lg:col-span-3"
      style={delay(360)}
      aria-labelledby="security-title"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="security-title" className="text-lg font-medium text-white">
            Account security
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            What protects your account right now.
          </p>
        </div>
        <ButtonLink
          href="/account#security"
          variant="secondary"
          icon={<ArrowUpRight className="size-4" />}
        >
          Manage
        </ButtonLink>
      </div>
      <ul className="mt-6 divide-y divide-white/[0.06]">
        {securityItems.map(({ done, icon: Icon, title, text }) => (
          <li
            key={title}
            className="flex items-start gap-4 py-4 first:pt-0 last:pb-0"
          >
            <span
              className={cn(
                "grid size-9 shrink-0 place-items-center rounded-xl ring-1",
                done
                  ? "bg-mint/10 text-mint ring-mint/20"
                  : "bg-white/[0.03] text-zinc-500 ring-white/10",
              )}
            >
              <Icon className="size-[17px]" />
            </span>
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "text-sm font-medium",
                  done ? "text-white" : "text-zinc-400",
                )}
              >
                {title}
              </p>
              <p className="text-[13px] text-zinc-500">{text}</p>
            </div>
            {done ? (
              <Check
                className="text-mint mt-1 size-4 shrink-0"
                aria-label="Active"
              />
            ) : (
              <ShieldAlert
                className="mt-1 size-4 shrink-0 text-zinc-600"
                aria-label="Not available yet"
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

const roadmap: Array<{
  icon: typeof Check;
  title: string;
  text: string;
  state: "done" | "next" | "later";
}> = [
  {
    icon: UserRoundCheck,
    title: "Your account",
    text: "Secure sign-in and profile",
    state: "done",
  },
  {
    icon: Building2,
    title: "Company workspace",
    text: "Create your organization",
    state: "done",
  },
  {
    icon: Users,
    title: "Team & roles",
    text: "Invite colleagues, set permissions",
    state: "done",
  },
  {
    icon: FileText,
    title: "Documents",
    text: "Upload and organize files",
    state: "done",
  },
  {
    icon: Sparkles,
    title: "AI assistant",
    text: "Ask questions, get cited answers",
    state: "done",
  },
];

function RoadmapPanel() {
  return (
    <section
      className="glass animate-in relative overflow-hidden rounded-3xl p-6 lg:col-span-2"
      style={delay(440)}
      aria-labelledby="roadmap-title"
    >
      <div
        aria-hidden="true"
        className="bg-orchid/20 absolute -top-20 -right-20 size-56 rounded-full blur-3xl"
      />
      <h2
        id="roadmap-title"
        className="relative text-lg font-medium text-white"
      >
        Your workspace journey
      </h2>
      <p className="relative mt-1 text-sm text-zinc-400">
        Built in the open, one step at a time.
      </p>
      <ol className="before:from-mint/60 before:via-iris/40 relative mt-6 space-y-5 before:absolute before:top-2 before:bottom-2 before:left-[15px] before:w-px before:bg-gradient-to-b before:to-white/5">
        {roadmap.map(({ icon: Icon, title, text, state }) => (
          <li key={title} className="relative flex items-start gap-4">
            <span
              className={cn(
                "relative z-10 grid size-8 shrink-0 place-items-center rounded-full ring-1",
                state === "done" && "bg-mint text-ink ring-mint",
                state === "next" &&
                  "bg-ink text-iris-soft ring-iris/60 shadow-[0_0_20px_rgb(139_124_246/0.45)]",
                state === "later" && "bg-ink text-zinc-600 ring-white/10",
              )}
            >
              {state === "done" ? (
                <Check className="size-4" />
              ) : (
                <Icon className="size-4" />
              )}
            </span>
            <div className="pt-1">
              <p
                className={cn(
                  "flex items-center gap-2 text-sm font-medium",
                  state === "later" ? "text-zinc-400" : "text-white",
                )}
              >
                {title}
                {state === "next" && (
                  <span className="bg-iris/15 text-iris-soft rounded-full px-2 py-px text-[10px] font-medium tracking-wide uppercase">
                    Next
                  </span>
                )}
              </p>
              <p className="text-[13px] text-zinc-500">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-10" aria-busy="true" aria-label="Loading">
      <div className="space-y-4">
        <div className="h-3 w-24 animate-pulse rounded bg-white/[0.06]" />
        <div className="h-12 w-80 max-w-full animate-pulse rounded-xl bg-white/[0.06]" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded bg-white/[0.04]" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-[104px] animate-pulse rounded-2xl bg-white/[0.04]"
          />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="h-80 animate-pulse rounded-3xl bg-white/[0.04] lg:col-span-3" />
        <div className="h-80 animate-pulse rounded-3xl bg-white/[0.04] lg:col-span-2" />
      </div>
    </div>
  );
}
