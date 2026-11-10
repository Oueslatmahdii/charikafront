"use client";

import { useActionState } from "react";

import { changePassword } from "@/app/actions/account";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { LockCountdown } from "@/components/ui/lock-countdown";
import { PasswordField } from "@/components/ui/password-field";
import { initialFormState } from "@/lib/types";

export function PasswordForm() {
  const [state, formAction, pending] = useActionState(
    changePassword,
    initialFormState,
  );

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.status === "success" && (
        <Alert tone="success">{state.message}</Alert>
      )}
      {state.retryAfter ? (
        <LockCountdown seconds={state.retryAfter} />
      ) : (
        state.status === "error" &&
        state.message && <Alert tone="error">{state.message}</Alert>
      )}

      {/* A new key after each success remounts the fields: they come back empty. */}
      <div key={state.submittedAt ?? 0} className="space-y-5">
        <PasswordField
          name="current_password"
          label="Current password"
          autoComplete="current-password"
          error={state.fieldErrors?.current_password}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <PasswordField
            name="new_password"
            label="New password"
            autoComplete="new-password"
            error={state.fieldErrors?.new_password}
            showStrength
          />
          <PasswordField
            name="confirm_password"
            label="Confirm new password"
            autoComplete="new-password"
            error={state.fieldErrors?.confirm_password}
          />
        </div>
      </div>

      <div className="flex flex-col-reverse items-start justify-between gap-4 sm:flex-row sm:items-center">
        <p className="text-[13px] text-zinc-500">
          You&apos;ll stay signed in here; other devices will be signed out.
        </p>
        <Button type="submit" loading={pending}>
          {pending ? "Updating…" : "Update password"}
        </Button>
      </div>
    </form>
  );
}
