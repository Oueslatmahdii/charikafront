"use client";

import { ArrowLeft, MailCheck, Mail, Terminal } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";

import { requestPasswordReset } from "@/app/actions/auth";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { initialFormState } from "@/lib/types";

export function ForgotPasswordForm({ showDevHint }: { showDevHint: boolean }) {
  const [state, formAction, pending] = useActionState(
    requestPasswordReset,
    initialFormState,
  );

  if (state.status === "success") {
    return (
      <div className="animate-in space-y-6">
        <div className="glass rounded-2xl p-6">
          <span className="bg-mint/10 text-mint ring-mint/25 mb-4 grid size-12 place-items-center rounded-2xl ring-1">
            <MailCheck className="size-6" />
          </span>
          <h2 className="text-lg font-medium text-white">Check your inbox</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
            {state.message}
          </p>
          <p className="mt-3 text-sm text-zinc-500">
            The link works once and expires in 30 minutes. Didn&apos;t get it?
            Check spam, or try again in a moment.
          </p>
        </div>
        {showDevHint && (
          <Alert tone="info" title="Development mode">
            <span className="inline-flex items-center gap-1.5">
              <Terminal className="size-3.5" /> No real emails yet: the reset
              link is printed in the backend terminal.
            </span>
          </Alert>
        )}
        <BackToLogin />
      </div>
    );
  }

  return (
    <form action={formAction} className="animate-in space-y-5" noValidate>
      {state.status === "error" && state.message && (
        <Alert tone="error">{state.message}</Alert>
      )}
      <Field
        id="email"
        name="email"
        type="email"
        label="Work email"
        placeholder="you@company.com"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
        icon={<Mail />}
      />
      <Button type="submit" size="lg" className="w-full" loading={pending}>
        {pending ? "Sending link…" : "Send reset link"}
      </Button>
      <BackToLogin />
    </form>
  );
}

function BackToLogin() {
  return (
    <p className="text-center">
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-400 transition-colors hover:text-white"
      >
        <ArrowLeft className="size-4" /> Back to sign in
      </Link>
    </p>
  );
}
