import {
  ArrowRight,
  Building2,
  Fingerprint,
  MessageSquareQuote,
} from "lucide-react";
import { cookies } from "next/headers";
import { Suspense } from "react";

import { Aurora } from "@/components/brand/aurora";
import { Logo } from "@/components/brand/logo";
import { ApiStatus, StatusPill } from "@/components/landing/api-status";
import { ProductPreview } from "@/components/landing/product-preview";
import { ButtonLink } from "@/components/ui/button";
import { REFRESH_COOKIE } from "@/lib/auth-cookies";
import { cn, delay } from "@/lib/cn";

const features = [
  {
    icon: Fingerprint,
    status: "Live",
    title: "Secure accounts",
    text: "Argon2id passwords, rotating sessions, brute-force lockout and stolen-token detection — from day one.",
  },
  {
    icon: Building2,
    status: "Next",
    title: "A workspace per company",
    text: "Each company gets its own private space. Data never crosses from one organization to another.",
  },
  {
    icon: MessageSquareQuote,
    status: "Planned",
    title: "Ask your documents",
    text: "Upload contracts, policies and reports, then ask questions in plain language — answers cite the page.",
  },
] as const;

export default function Home() {
  return (
    <div className="relative min-h-dvh overflow-hidden">
      <Aurora />

      {/* Navigation */}
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Logo />
        <nav className="flex items-center gap-2" aria-label="Account">
          <Suspense fallback={<GuestLinks />}>
            <AccountLinks />
          </Suspense>
        </nav>
      </header>

      <main className="relative z-10">
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-16 px-5 pt-10 pb-24 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:pt-20">
          <div>
            <div className="animate-in">
              <Suspense
                fallback={<StatusPill ok={null} label="Checking status…" />}
              >
                <ApiStatus />
              </Suspense>
            </div>
            <h1
              className="animate-in font-display mt-8 text-[clamp(3.2rem,8vw,6.2rem)] leading-[0.95] tracking-[-0.02em] text-white"
              style={delay(80)}
            >
              Your company,
              <br />
              <em className="text-aurora pr-2">understood.</em>
            </h1>
            <p
              className="animate-in mt-7 max-w-xl text-lg leading-relaxed text-zinc-400"
              style={delay(160)}
            >
              CharikaIA turns your documents, policies and know-how into a
              private workspace your whole team can ask questions to — with
              answers you can trust, traced back to the exact page.
            </p>
            <div
              className="animate-in mt-10 flex flex-wrap gap-3"
              style={delay(240)}
            >
              <ButtonLink
                href="/register"
                size="lg"
                icon={
                  <ArrowRight className="size-4 transition-transform group-hover/btn:translate-x-0.5" />
                }
              >
                Create your account
              </ButtonLink>
              <ButtonLink href="/login" size="lg" variant="secondary">
                Sign in
              </ButtonLink>
            </div>
            <p
              className="animate-in mt-8 font-mono text-[11px] tracking-wider text-zinc-500 uppercase"
              style={delay(320)}
            >
              Argon2id · Rotating sessions · Tenant isolation
            </p>
          </div>

          <div className="animate-in" style={delay(200)}>
            <ProductPreview />
          </div>
        </section>

        {/* Features */}
        <section
          className="mx-auto max-w-6xl px-5 pb-28 sm:px-8"
          aria-labelledby="features-title"
        >
          <h2
            id="features-title"
            className="font-display max-w-2xl text-4xl leading-tight text-white sm:text-5xl"
          >
            Built in the open,{" "}
            <em className="text-aurora">one solid step at a time.</em>
          </h2>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {features.map(({ icon: Icon, status, title, text }) => (
              <article
                key={title}
                className="glass group rounded-3xl p-7 transition-transform duration-500 hover:-translate-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="bg-iris/10 text-iris-soft ring-iris/20 grid size-11 place-items-center rounded-2xl ring-1">
                    <Icon className="size-5" />
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-wide uppercase",
                      status === "Live" &&
                        "bg-mint/10 text-mint ring-mint/25 ring-1",
                      status === "Next" &&
                        "bg-iris/10 text-iris-soft ring-iris/25 ring-1",
                      status === "Planned" &&
                        "bg-white/[0.04] text-zinc-400 ring-1 ring-white/10",
                    )}
                  >
                    {status}
                  </span>
                </div>
                <h3 className="mt-6 text-lg font-medium text-white">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  {text}
                </p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/[0.06]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 py-8 text-xs text-zinc-500 sm:flex-row sm:px-8">
          <span>© 2026 CharikaIA</span>
          <span>
            Your data stays yours — isolated, encrypted in transit, never sold.
          </span>
        </div>
      </footer>
    </div>
  );
}

/** Signed in? Show "Open dashboard" instead of the sign-in buttons. */
async function AccountLinks() {
  const signedIn = (await cookies()).has(REFRESH_COOKIE);
  if (!signedIn) return <GuestLinks />;
  return (
    <ButtonLink
      href="/dashboard"
      variant="secondary"
      icon={<ArrowRight className="size-4" />}
    >
      Open dashboard
    </ButtonLink>
  );
}

function GuestLinks() {
  return (
    <>
      <ButtonLink href="/login" variant="ghost">
        Sign in
      </ButtonLink>
      <ButtonLink href="/register" variant="secondary">
        Get started
      </ButtonLink>
    </>
  );
}
