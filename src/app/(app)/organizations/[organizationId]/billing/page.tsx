import {
  Check,
  CreditCard,
  FileText,
  Gauge,
  HardDrive,
  Lock,
  Receipt,
  Sparkles,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import {
  cancelSubscription,
  resumeSubscription,
  startCheckout,
} from "@/app/actions/billing";
import { LocalTime } from "@/components/app/local-time";
import { ActionButton } from "@/components/ui/action-button";
import { Alert } from "@/components/ui/alert";
import { cn, delay } from "@/lib/cn";
import { getBilling, getOrganization } from "@/lib/dal";
import { can, formatPrice, usagePercent } from "@/lib/organizations";
import type { BillingOverview, FormState, Plan } from "@/lib/types";

export const metadata: Metadata = { title: "Billing" };

type Props = PageProps<"/organizations/[organizationId]/billing">;

export default function BillingPage({ params, searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <div className="h-96 animate-pulse rounded-3xl bg-white/[0.04]" />
      }
    >
      <Billing params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Billing({ params, searchParams }: Props) {
  const [{ organizationId }, query] = await Promise.all([params, searchParams]);
  const org = await getOrganization(organizationId);
  if (!can(org, "billing:read")) notFound();
  const billing = await getBilling(org.id);
  const { subscription } = billing;

  return (
    <div className="space-y-8">
      {query.checkout === "paid" && (
        <Alert tone="success" title="Payment received ✨">
          You&apos;re on the {subscription.plan.name} plan.
        </Alert>
      )}
      {query.checkout === "failed" && (
        <Alert tone="error" title="The payment failed">
          Nothing was charged. Try again or use another payment method.
        </Alert>
      )}
      {subscription.status === "past_due" && subscription.grace_until && (
        <Alert tone="error" title="Payment overdue">
          The last payment failed. Unless it&apos;s paid, the organization moves
          to the Free plan on <LocalTime iso={subscription.grace_until} mode="date" />.
        </Alert>
      )}

      <CurrentPlan organizationId={org.id} billing={billing} />
      <UsagePanel billing={billing} />
      <PlanCards organizationId={org.id} billing={billing} />
      <Invoices billing={billing} />
    </div>
  );
}

function Panel({
  index,
  icon,
  title,
  description,
  children,
  labelId,
}: {
  index: number;
  icon: ReactNode;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  labelId: string;
}) {
  return (
    <section
      className="glass animate-in rounded-3xl p-6 sm:p-8"
      style={delay(100 + index * 90)}
      aria-labelledby={labelId}
    >
      <div className="mb-6 flex items-start gap-4">
        <span className="bg-iris/10 text-iris-soft ring-iris/20 grid size-10 shrink-0 place-items-center rounded-xl ring-1 [&_svg]:size-[18px]">
          {icon}
        </span>
        <div>
          <h2 id={labelId} className="text-lg font-medium text-white">
            {title}
          </h2>
          {description && (
            <p className="text-sm text-zinc-400">{description}</p>
          )}
        </div>
      </div>
      {children}
    </section>
  );
}

function CurrentPlan({
  organizationId,
  billing,
}: {
  organizationId: string;
  billing: BillingOverview;
}) {
  const { subscription, can_manage } = billing;
  const plan = subscription.plan;
  const paid = plan.price_cents > 0;

  return (
    <Panel
      index={0}
      icon={<CreditCard />}
      title="Current plan"
      labelId="current-plan-title"
    >
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p
            className="font-display text-4xl tracking-tight text-white"
            data-testid="current-plan"
          >
            {plan.name}
          </p>
          <p className="mt-2 text-sm text-zinc-400">
            {paid ? (
              <>
                {formatPrice(plan.price_cents, plan.currency)} / month
                {subscription.current_period_end && (
                  <>
                    {" · "}
                    {subscription.cancel_at_period_end ? "ends" : "renews"} on{" "}
                    <LocalTime
                      iso={subscription.current_period_end}
                      mode="date"
                    />
                  </>
                )}
              </>
            ) : (
              "Free forever — upgrade when your team grows."
            )}
          </p>
          {subscription.cancel_at_period_end && (
            <p className="mt-2 text-sm text-amber-200">
              Cancelled: the organization moves to Free at the end of the
              period. Your data is kept.
            </p>
          )}
        </div>
        {can_manage && paid && (
          <div>
            {subscription.cancel_at_period_end ? (
              <ActionButton
                action={resumeSubscription.bind(null, organizationId)}
                pendingLabel="Resuming…"
              >
                Resume subscription
              </ActionButton>
            ) : (
              <ActionButton
                action={cancelSubscription.bind(null, organizationId)}
                variant="danger"
                confirmLabel="Click again to cancel"
                pendingLabel="Cancelling…"
              >
                Cancel subscription
              </ActionButton>
            )}
          </div>
        )}
      </div>
    </Panel>
  );
}

function UsagePanel({ billing }: { billing: BillingOverview }) {
  const { usage, subscription } = billing;
  const plan = subscription.plan;
  const mb = usage.storage_bytes / (1024 * 1024);
  const meters = [
    {
      icon: <Users />,
      label: "Members (incl. pending invitations)",
      used: usage.members,
      limit: plan.members,
      text: `${usage.members}`,
    },
    {
      icon: <FileText />,
      label: "Documents",
      used: usage.documents,
      limit: plan.documents,
      text: `${usage.documents}`,
    },
    {
      icon: <HardDrive />,
      label: "Storage",
      used: mb,
      limit: plan.storage_mb,
      text: mb < 1 ? `${(mb * 1024).toFixed(0)} KB` : `${mb.toFixed(1)} MB`,
      unit: " MB",
    },
    {
      icon: <Sparkles />,
      label: "AI questions this month",
      used: usage.questions_this_month,
      limit: plan.questions_per_month,
      text: `${usage.questions_this_month}`,
    },
  ];

  return (
    <Panel
      index={1}
      icon={<Gauge />}
      title="Usage"
      description="Limits apply when something is added. Nothing is ever deleted."
      labelId="usage-title"
    >
      <ul className="grid gap-5 sm:grid-cols-2">
        {meters.map((m) => {
          const percent = usagePercent(m.used, m.limit);
          return (
            <li key={m.label}>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="flex items-center gap-2 text-zinc-300 [&_svg]:size-4">
                  <span className="text-iris-soft">{m.icon}</span>
                  {m.label}
                </span>
                <span className="text-zinc-400 tabular-nums">
                  {m.text} /{" "}
                  {m.limit === null
                    ? "unlimited"
                    : `${m.limit.toLocaleString("en")}${m.unit ?? ""}`}
                </span>
              </div>
              <div
                className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.06]"
                role="progressbar"
                aria-label={m.label}
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={cn(
                    "h-full rounded-full transition-all",
                    percent >= 100
                      ? "bg-rose-400"
                      : percent >= 80
                        ? "bg-amber-300"
                        : "bg-[linear-gradient(90deg,#b9b0ff,#e98bf5)]",
                  )}
                  style={{ width: `${Math.max(percent, m.used > 0 ? 2 : 0)}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

function PlanCards({
  organizationId,
  billing,
}: {
  organizationId: string;
  billing: BillingOverview;
}) {
  const current = billing.subscription.plan.id;
  return (
    <section aria-label="Plans" className="grid gap-4 lg:grid-cols-3">
      {billing.plans.map((plan, index) => (
        <PlanCard
          key={plan.id}
          index={index}
          plan={plan}
          current={plan.id === current}
          action={
            billing.can_manage && plan.price_cents > 0 && plan.id !== current
              ? startCheckout.bind(null, organizationId, plan.id)
              : undefined
          }
          canManage={billing.can_manage}
        />
      ))}
    </section>
  );
}

function PlanCard({
  plan,
  current,
  action,
  canManage,
  index,
}: {
  plan: Plan;
  current: boolean;
  action?: () => Promise<FormState>;
  canManage: boolean;
  index: number;
}) {
  return (
    <article
      className={cn(
        "animate-in flex flex-col rounded-3xl p-6",
        current ? "border-iris/40 bg-iris/[0.06] border" : "glass",
      )}
      style={delay(280 + index * 80)}
      aria-label={`${plan.name} plan`}
    >
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-white">{plan.name}</h3>
        {current && (
          <span className="bg-iris/15 text-iris-soft rounded-full px-2.5 py-0.5 text-xs">
            Current
          </span>
        )}
      </div>
      <p className="mt-3 text-3xl font-medium tracking-tight text-white">
        {formatPrice(plan.price_cents, plan.currency)}
        <span className="text-sm font-normal text-zinc-400"> / month</span>
      </p>
      <ul className="mt-5 flex-1 space-y-2.5 text-sm text-zinc-300">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2">
            <Check className="text-mint mt-0.5 size-4 shrink-0" />
            {feature}
          </li>
        ))}
      </ul>
      <div className="mt-6">
        {action ? (
          <ActionButton
            action={action}
            variant="primary"
            pendingLabel="Opening checkout…"
          >
            {plan.price_cents > 0 ? `Upgrade to ${plan.name}` : plan.name}
          </ActionButton>
        ) : (
          !current &&
          !canManage &&
          plan.price_cents > 0 && (
            <p className="flex items-center gap-2 text-xs text-zinc-500">
              <Lock className="size-3.5" /> Only an owner can change the plan.
            </p>
          )
        )}
      </div>
    </article>
  );
}

function Invoices({ billing }: { billing: BillingOverview }) {
  return (
    <Panel
      index={4}
      icon={<Receipt />}
      title="Invoices"
      labelId="invoices-title"
    >
      {billing.invoices.length === 0 ? (
        <p className="text-sm text-zinc-500">No invoices yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs tracking-wide text-zinc-500 uppercase">
              <tr>
                <th className="pb-3 font-medium">Date</th>
                <th className="pb-3 font-medium">Plan</th>
                <th className="pb-3 font-medium">Period</th>
                <th className="pb-3 font-medium">Amount</th>
                <th className="pb-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-zinc-300">
              {billing.invoices.map((invoice) => (
                <tr key={invoice.id}>
                  <td className="py-3">
                    <LocalTime iso={invoice.created_at} mode="date" />
                  </td>
                  <td className="py-3 capitalize">{invoice.plan}</td>
                  <td className="py-3 text-zinc-400">
                    {invoice.period_start && invoice.period_end ? (
                      <>
                        <LocalTime iso={invoice.period_start} mode="date" /> –{" "}
                        <LocalTime iso={invoice.period_end} mode="date" />
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="py-3 tabular-nums">
                    {formatPrice(invoice.amount_cents, invoice.currency)}
                  </td>
                  <td className="py-3">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs",
                        invoice.status === "paid"
                          ? "bg-mint/10 text-mint"
                          : "bg-rose-500/10 text-rose-300",
                      )}
                    >
                      {invoice.status === "paid" ? "Paid" : "Failed"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
