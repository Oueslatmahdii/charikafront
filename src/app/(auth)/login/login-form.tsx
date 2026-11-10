"use client";

import { ArrowRight, Mail } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";

import { login } from "@/app/actions/auth";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { LockCountdown } from "@/components/ui/lock-countdown";
import { PasswordField } from "@/components/ui/password-field";
import { initialFormState, type FormState } from "@/lib/types";

export function LoginForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState(login, initialFormState);
  // The lock is over once the countdown for THIS response has finished.
  const [unlockedFor, setUnlockedFor] = useState<FormState | null>(null);
  const locked = Boolean(state.retryAfter) && unlockedFor !== state;

  return (
    <form action={formAction} className="animate-in space-y-5" noValidate>
      {next && <input type="hidden" name="next" value={next} />}

      {locked && state.retryAfter ? (
        <LockCountdown
          seconds={state.retryAfter}
          onDone={() => setUnlockedFor(state)}
        />
      ) : (
        state.status === "error" &&
        state.message && <Alert tone="error">{state.message}</Alert>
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

      <PasswordField
        name="password"
        label="Password"
        autoComplete="current-password"
        error={state.fieldErrors?.password}
        aside={
          <Link
            href="/forgot-password"
            className="text-iris-soft text-[13px] transition-colors hover:text-white"
          >
            Forgot password?
          </Link>
        }
      />

      <Button
        type="submit"
        size="lg"
        className="w-full"
        loading={pending}
        disabled={locked}
      >
        {pending ? "Signing in…" : "Sign in"}
        {!pending && (
          <ArrowRight className="size-4 transition-transform group-hover/btn:translate-x-0.5" />
        )}
      </Button>

      <p className="pt-2 text-center text-sm text-zinc-400">
        New to CharikaIA?{" "}
        <Link
          href="/register"
          className="font-medium text-white underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}
