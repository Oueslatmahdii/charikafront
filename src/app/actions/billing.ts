"use server";

/**
 * Billing Server Actions (owner only — the backend checks billing:manage).
 *
 * Payment happens on the provider's checkout page: we only ask the backend
 * for its URL and send the browser there. The dev provider's page lives in
 * this app (/billing/checkout) and its buttons call `completeDevCheckout`.
 */

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { errorState, orgPath } from "@/lib/action-helpers";
import { api } from "@/lib/api";
import { requireAccessToken } from "@/lib/dal";
import type { FormState, PlanId } from "@/lib/types";

const PLAN_IDS: PlanId[] = ["free", "pro", "business"];

export async function startCheckout(
  organizationId: string,
  plan: PlanId,
): Promise<FormState> {
  const token = await requireAccessToken();
  if (!PLAN_IDS.includes(plan))
    return { status: "error", message: "Unknown plan." };
  let url: string;
  try {
    ({ checkout_url: url } = await api<{ checkout_url: string }>(
      orgPath(organizationId, "/billing/checkout"),
      { method: "POST", token, body: { plan } },
    ));
  } catch (error) {
    return errorState(error);
  }
  redirect(url);
}

async function subscriptionAction(
  organizationId: string,
  action: "cancel" | "resume",
  message: string,
): Promise<FormState> {
  const token = await requireAccessToken();
  try {
    await api(orgPath(organizationId, `/billing/${action}`), {
      method: "POST",
      token,
    });
  } catch (error) {
    return errorState(error);
  }
  refresh();
  return { status: "success", message };
}

export async function cancelSubscription(
  organizationId: string,
): Promise<FormState> {
  return subscriptionAction(
    organizationId,
    "cancel",
    "Subscription cancelled. You keep the plan until the end of the period.",
  );
}

export async function resumeSubscription(
  organizationId: string,
): Promise<FormState> {
  return subscriptionAction(organizationId, "resume", "Subscription resumed.");
}

export async function completeDevCheckout(
  organizationId: string,
  session: string,
  outcome: "paid" | "failed",
): Promise<FormState> {
  const token = await requireAccessToken();
  if (outcome !== "paid" && outcome !== "failed")
    return { status: "error", message: "Unknown outcome." };
  try {
    await api("/billing/dev/complete", {
      method: "POST",
      token,
      body: { session, outcome },
    });
  } catch (error) {
    return errorState(error);
  }
  redirect(orgPath(organizationId, `/billing?checkout=${outcome}`));
}
