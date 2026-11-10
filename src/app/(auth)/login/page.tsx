import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthHeader, FormSkeleton } from "@/components/auth/auth-header";
import { Alert } from "@/components/ui/alert";
import { safeNextPath } from "@/lib/validation";

import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <AuthHeader
        eyebrow="Welcome back"
        title={
          <>
            Sign in to <em className="text-aurora">your workspace</em>
          </>
        }
        subtitle="Pick up right where your team left off."
      />
      {/* The URL (?next=, ?expired=...) is request data: it streams in behind Suspense. */}
      <Suspense fallback={<FormSkeleton />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const notices: Record<string, { tone: "success" | "info"; text: string }> = {
  reset: {
    tone: "success",
    text: "Your password has been reset. Sign in with your new password.",
  },
  logged_out: { tone: "info", text: "You've been signed out. See you soon." },
  expired: {
    tone: "info",
    text: "Your session has ended. Please sign in again.",
  },
};

async function LoginContent({
  searchParams,
}: {
  searchParams: PageProps<"/login">["searchParams"];
}) {
  const params = await searchParams;
  const notice = Object.keys(notices).find((key) => params[key] !== undefined);
  const next =
    typeof params.next === "string" ? safeNextPath(params.next) : undefined;

  return (
    <div className="space-y-5">
      {notice && (
        <Alert tone={notices[notice].tone}>{notices[notice].text}</Alert>
      )}
      {!notice && next && <Alert tone="info">Sign in to continue.</Alert>}
      <LoginForm next={next} />
    </div>
  );
}
