import { CreditCard, FlaskConical, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { completeDevCheckout } from "@/app/actions/billing";
import { ActionButton } from "@/components/ui/action-button";
import { Alert } from "@/components/ui/alert";
import { getCheckoutSession } from "@/lib/dal";
import { formatPrice } from "@/lib/organizations";

export const metadata: Metadata = { title: "Checkout" };

/**
 * The DEV payment provider's checkout page. With a real provider (Konnect,
 * Flouci, Stripe…) the browser goes to THEIR page instead, and they call our
 * webhook. This page calls the same webhook code path through the backend.
 */
export default function CheckoutPage({
  searchParams,
}: PageProps<"/billing/checkout">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto h-96 max-w-lg animate-pulse rounded-3xl bg-white/[0.04]" />
      }
    >
      <Checkout searchParams={searchParams} />
    </Suspense>
  );
}

async function Checkout({
  searchParams,
}: Pick<PageProps<"/billing/checkout">, "searchParams">) {
  const query = await searchParams;
  const token = typeof query.session === "string" ? query.session : "";
  const { session, error } = token
    ? await getCheckoutSession(token)
    : { session: null, error: "Missing checkout session." };

  if (!session) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <Alert tone="error" title="This checkout can't be used">
          {error}
        </Alert>
        <Link href="/dashboard" className="text-iris-soft text-sm underline">
          Back to the dashboard
        </Link>
      </div>
    );
  }

  const { plan } = session;
  return (
    <div className="glass animate-in mx-auto max-w-lg rounded-3xl p-8">
      <div className="mb-6 flex items-center gap-3 rounded-xl border border-amber-300/20 bg-amber-300/[0.06] px-4 py-3 text-sm text-amber-100">
        <FlaskConical className="size-4 shrink-0" />
        Test checkout — no real card is charged.
      </div>
      <p className="text-xs tracking-[0.22em] text-zinc-500 uppercase">
        {session.organization_name}
      </p>
      <h1 className="font-display mt-2 text-3xl text-white">
        {plan.name} plan
      </h1>
      <p className="mt-2 text-2xl text-white">
        {formatPrice(plan.price_cents, plan.currency)}
        <span className="text-sm text-zinc-400"> / month</span>
      </p>
      <ul className="mt-5 space-y-1.5 text-sm text-zinc-300">
        {plan.features.map((f) => (
          <li key={f}>• {f}</li>
        ))}
      </ul>
      <div className="mt-8 flex flex-wrap items-start gap-3">
        <ActionButton
          action={completeDevCheckout.bind(
            null,
            session.organization_id,
            token,
            "paid",
          )}
          variant="primary"
          icon={<CreditCard className="size-4" />}
          pendingLabel="Paying…"
        >
          Pay {formatPrice(plan.price_cents, plan.currency)}
        </ActionButton>
        <ActionButton
          action={completeDevCheckout.bind(
            null,
            session.organization_id,
            token,
            "failed",
          )}
          variant="ghost"
          pendingLabel="Simulating…"
        >
          Simulate a failed payment
        </ActionButton>
      </div>
      <p className="mt-6 flex items-center gap-2 text-xs text-zinc-500">
        <ShieldCheck className="size-3.5" />
        Signed session · webhook verified with HMAC
      </p>
      <Link
        href={`/organizations/${session.organization_id}/billing`}
        className="mt-4 inline-block text-sm text-zinc-400 underline-offset-4 hover:underline"
      >
        Cancel and go back
      </Link>
    </div>
  );
}
