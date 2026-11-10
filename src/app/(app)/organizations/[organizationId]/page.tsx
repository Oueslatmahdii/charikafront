import {
  ArrowUpRight,
  Building2,
  CalendarDays,
  Check,
  FileText,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { LocalTime } from "@/components/app/local-time";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button";
import { cn, delay } from "@/lib/cn";
import { getDocuments, getMembers, getOrganization } from "@/lib/dal";
import { PERMISSIONS, ROLES, can } from "@/lib/organizations";
import type { Organization } from "@/lib/types";

export const metadata: Metadata = { title: "Organization" };

type Props = PageProps<"/organizations/[organizationId]">;

export default function OrganizationPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <Overview params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Overview({ params, searchParams }: Props) {
  const [{ organizationId }, query] = await Promise.all([params, searchParams]);
  const org = await getOrganization(organizationId);
  const [members, documents] = await Promise.all([
    getMembers(org.id),
    getDocuments(org.id, { page: 1 }),
  ]);
  const teamSize = members.total;

  return (
    <div className="space-y-8">
      {query.created !== undefined && (
        <Alert tone="success" title={`${org.name} is ready ✨`}>
          You&apos;re its owner. Next step: invite your team.
        </Alert>
      )}
      {query.joined !== undefined && (
        <Alert tone="success" title={`Welcome to ${org.name} 👋`}>
          You joined as {ROLES[org.role].label.toLowerCase()}.
        </Alert>
      )}

      <section className="grid gap-4 sm:grid-cols-3" aria-label="Summary">
        <StatCard index={0} icon={<ShieldCheck />} label="Your role">
          {ROLES[org.role].label}
        </StatCard>
        <StatCard index={1} icon={<CalendarDays />} label="Created">
          <LocalTime iso={org.created_at} mode="date" />
        </StatCard>
        <StatCard index={2} icon={<Users />} label="Team">
          <Link
            href={`/organizations/${org.id}/team`}
            className="underline-offset-4 hover:underline"
          >
            {teamSize} member{teamSize === 1 ? "" : "s"}
          </Link>
        </StatCard>
      </section>

      <div className="grid gap-4 lg:grid-cols-5">
        <AccessPanel org={org} />
        <SetupPanel
          org={org}
          teamSize={teamSize}
          documentCount={documents.total}
        />
      </div>
    </div>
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
      className="glass animate-in rounded-2xl p-5"
      style={delay(100 + index * 80)}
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

/** What the current user's role allows — the same rules the backend enforces. */
function AccessPanel({ org }: { org: Organization }) {
  return (
    <section
      className="glass animate-in rounded-3xl p-6 lg:col-span-3"
      style={delay(340)}
      aria-labelledby="access-title"
    >
      <h2 id="access-title" className="text-lg font-medium text-white">
        Your access
      </h2>
      <p className="mt-1 text-sm text-zinc-400">{ROLES[org.role].summary}</p>
      <ul className="mt-6 divide-y divide-white/[0.06]">
        {PERMISSIONS.map(({ id, label }) => {
          // Straight from the backend's answer for THIS member.
          const allowed = can(org, id);
          return (
            <li
              key={id}
              className="flex items-center gap-4 py-3 first:pt-0 last:pb-0"
            >
              <span
                className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-lg ring-1",
                  allowed
                    ? "bg-mint/10 text-mint ring-mint/20"
                    : "bg-white/[0.03] text-zinc-600 ring-white/10",
                )}
              >
                {allowed ? (
                  <Check className="size-4" />
                ) : (
                  <Lock className="size-3.5" />
                )}
              </span>
              <span
                className={cn(
                  "flex-1 text-sm",
                  allowed ? "text-white" : "text-zinc-500",
                )}
              >
                {label}
              </span>
            </li>
          );
        })}
      </ul>
      {can(org, "org:update") && (
        <ButtonLink
          href={`/organizations/${org.id}/settings`}
          variant="secondary"
          className="mt-6"
          icon={<ArrowUpRight className="size-4" />}
        >
          Open settings
        </ButtonLink>
      )}
    </section>
  );
}

const setupSteps = (teamSize: number, documentCount: number) => [
  { icon: Building2, title: "Create the organization", done: true },
  { icon: Users, title: "Invite your teammates", done: teamSize > 1 },
  {
    icon: FileText,
    title: "Upload your first documents",
    done: documentCount > 0,
  },
  { icon: Sparkles, title: "Ask the AI assistant", done: documentCount > 0 },
];

function SetupPanel({
  org,
  teamSize,
  documentCount,
}: {
  org: Organization;
  teamSize: number;
  documentCount: number;
}) {
  const steps = setupSteps(teamSize, documentCount);
  const done = steps.filter((s) => s.done).length;
  const percent = Math.round((done / steps.length) * 100);

  return (
    <section
      className="glass animate-in relative overflow-hidden rounded-3xl p-6 lg:col-span-2"
      style={delay(420)}
      aria-labelledby="setup-title"
    >
      <div
        aria-hidden="true"
        className="bg-mint/10 absolute -right-20 -bottom-20 size-56 rounded-full blur-3xl"
      />
      <div className="relative flex items-baseline justify-between">
        <h2 id="setup-title" className="text-lg font-medium text-white">
          Set up {org.name}
        </h2>
        <span className="text-sm text-zinc-400">{percent}%</span>
      </div>
      <div
        className="relative mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.06]"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Setup progress"
      >
        <div
          className="from-iris-soft via-orchid to-mint h-full rounded-full bg-gradient-to-r"
          style={{ width: `${percent}%` }}
        />
      </div>
      <ol className="relative mt-6 space-y-4">
        {steps.map(({ icon: Icon, title, done }) => (
          <li key={title} className="flex items-center gap-3">
            <span
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-full ring-1",
                done
                  ? "bg-mint text-ink ring-mint"
                  : "bg-ink text-zinc-500 ring-white/10",
              )}
            >
              {done ? (
                <Check className="size-4" />
              ) : (
                <Icon className="size-4" />
              )}
            </span>
            <span
              className={cn(
                "flex-1 text-sm",
                done ? "text-white" : "text-zinc-400",
              )}
            >
              {title}
            </span>
            {!done && (
              <span className="rounded-full border border-white/[0.06] px-1.5 py-px text-[10px] text-zinc-500">
                Soon
              </span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading">
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-[104px] animate-pulse rounded-2xl bg-white/[0.04]"
          />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="h-72 animate-pulse rounded-3xl bg-white/[0.04] lg:col-span-3" />
        <div className="h-72 animate-pulse rounded-3xl bg-white/[0.04] lg:col-span-2" />
      </div>
    </div>
  );
}
