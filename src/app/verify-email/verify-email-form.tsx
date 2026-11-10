"use client";

import { useActionState } from "react";

import { verifyEmail } from "@/app/actions/notifications";
import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { initialFormState } from "@/lib/types";

export function VerifyEmailForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(
    () => verifyEmail(token),
    initialFormState,
  );

  if (!token)
    return (
      <p className="mt-4 text-sm text-zinc-400">
        This link is incomplete. Open the link from the email again.
      </p>
    );

  if (state.status === "success")
    return (
      <div className="mt-6 space-y-5">
        <Alert tone="success">Your email is confirmed. Thank you!</Alert>
        <ButtonLink href="/dashboard">Continue to CharikaIA</ButtonLink>
      </div>
    );

  return (
    <form action={action} className="mt-4 space-y-5">
      <p className="text-sm text-zinc-400">
        One click to confirm this address belongs to you.
      </p>
      {state.status === "error" && <Alert tone="error">{state.message}</Alert>}
      <Button type="submit" size="lg" className="w-full" loading={pending}>
        {pending ? "Confirming…" : "Confirm my email"}
      </Button>
    </form>
  );
}
