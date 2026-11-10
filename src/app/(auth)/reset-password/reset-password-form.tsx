"use client";

import { useActionState } from "react";

import { resetPassword } from "@/app/actions/auth";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PasswordField } from "@/components/ui/password-field";
import { initialFormState } from "@/lib/types";
import Link from "next/link";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(
    resetPassword,
    initialFormState,
  );

  return (
    <form action={formAction} className="animate-in space-y-5" noValidate>
      <input type="hidden" name="token" value={token} />

      {state.status === "error" && state.message && (
        <Alert tone="error">
          {state.message}{" "}
          <Link
            href="/forgot-password"
            className="font-medium text-white underline underline-offset-4"
          >
            Request a new link
          </Link>
        </Alert>
      )}

      <PasswordField
        name="password"
        label="New password"
        autoComplete="new-password"
        error={state.fieldErrors?.password}
        showStrength
      />
      <PasswordField
        name="confirm_password"
        label="Confirm new password"
        autoComplete="new-password"
        error={state.fieldErrors?.confirm_password}
      />

      <Button type="submit" size="lg" className="w-full" loading={pending}>
        {pending ? "Saving…" : "Set new password"}
      </Button>
      <p className="text-center text-[13px] text-zinc-500">
        For your security, you&apos;ll be signed out on all devices.
      </p>
    </form>
  );
}
