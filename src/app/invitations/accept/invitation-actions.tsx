"use client";

import { Check } from "lucide-react";
import { useActionState } from "react";

import { acceptInvitation, declineInvitation } from "@/app/actions/invitations";
import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { initialFormState } from "@/lib/types";

export function InvitationActions({ token }: { token: string }) {
  const [accepted, acceptAction, accepting] = useActionState(
    () => acceptInvitation(token),
    initialFormState,
  );
  const [declined, declineAction, declining] = useActionState(
    () => declineInvitation(token),
    initialFormState,
  );

  if (declined.status === "success")
    return (
      <div className="space-y-4 text-center">
        <Alert tone="info">
          Invitation declined. Nobody was added to the organization.
        </Alert>
        <ButtonLink href="/dashboard" variant="secondary">
          Go to your dashboard
        </ButtonLink>
      </div>
    );

  const error =
    (accepted.status === "error" && accepted.message) ||
    (declined.status === "error" && declined.message);

  return (
    <div className="space-y-4">
      {error && <Alert tone="error">{error}</Alert>}
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <form action={acceptAction}>
          <Button
            type="submit"
            size="lg"
            className="w-full"
            loading={accepting}
            disabled={declining}
            icon={<Check className="size-4" />}
          >
            {accepting ? "Joining…" : "Accept invitation"}
          </Button>
        </form>
        <form action={declineAction}>
          <Button
            type="submit"
            size="lg"
            variant="ghost"
            className="w-full"
            loading={declining}
            disabled={accepting}
          >
            {declining ? "Declining…" : "Decline"}
          </Button>
        </form>
      </div>
    </div>
  );
}
