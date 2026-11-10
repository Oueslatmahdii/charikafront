"use client";

import { Mail, UserRound } from "lucide-react";
import { useActionState } from "react";

import { updateProfile } from "@/app/actions/account";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { initialFormState } from "@/lib/types";

export function ProfileForm({
  fullName,
  email,
}: {
  fullName: string;
  email: string;
}) {
  const [state, formAction, pending] = useActionState(
    updateProfile,
    initialFormState,
  );

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.status === "success" && (
        <Alert tone="success">{state.message}</Alert>
      )}
      {state.status === "error" && state.message && (
        <Alert tone="error">{state.message}</Alert>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id="full_name"
          name="full_name"
          label="Full name"
          autoComplete="name"
          required
          maxLength={100}
          defaultValue={state.values?.full_name ?? fullName}
          error={state.fieldErrors?.full_name}
          icon={<UserRound />}
        />
        <Field
          id="email"
          label="Email"
          type="email"
          value={email}
          readOnly
          icon={<Mail />}
          hint="Changing your email will be possible once email verification is available."
        />
      </div>

      <div className="flex justify-end">
        <Button type="submit" loading={pending}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
