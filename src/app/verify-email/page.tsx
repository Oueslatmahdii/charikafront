import { MailCheck } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { Aurora } from "@/components/brand/aurora";
import { Logo } from "@/components/brand/logo";

import { VerifyEmailForm } from "./verify-email-form";

export const metadata: Metadata = {
  title: "Confirm your email",
  referrer: "no-referrer", // the URL contains a one-time token
};

/** Opened from the verification email: /verify-email?token=... */
export default function VerifyEmailPage({
  searchParams,
}: PageProps<"/verify-email">) {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-5 py-12">
      <Aurora intensity="soft" />
      <div className="relative w-full max-w-md">
        <div className="mb-10 flex justify-center">
          <Logo />
        </div>
        <section className="glass animate-in rounded-3xl px-6 py-10 text-center sm:px-10">
          <span className="text-iris-soft ring-iris/30 bg-iris/10 mx-auto grid size-14 place-items-center rounded-2xl ring-1">
            <MailCheck className="size-6" />
          </span>
          <h1 className="font-display mt-6 text-3xl text-white">
            Confirm your email
          </h1>
          <Suspense fallback={<div className="mt-6 h-11" />}>
            <TokenForm searchParams={searchParams} />
          </Suspense>
        </section>
      </div>
    </main>
  );
}

async function TokenForm({
  searchParams,
}: {
  searchParams: PageProps<"/verify-email">["searchParams"];
}) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : "";
  return <VerifyEmailForm token={token} />;
}
