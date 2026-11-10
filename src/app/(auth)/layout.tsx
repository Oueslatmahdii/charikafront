import { Fingerprint, KeyRound, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

import { Aurora } from "@/components/brand/aurora";
import { Logo } from "@/components/brand/logo";
import { delay } from "@/lib/cn";

const promises = [
  {
    icon: Fingerprint,
    title: "Passwords that stay secret",
    text: "Hashed with Argon2id — even we can't read them.",
  },
  {
    icon: KeyRound,
    title: "Sessions you control",
    text: "Sign out one device or every device in one click.",
  },
  {
    icon: ShieldCheck,
    title: "Guarded by default",
    text: "Brute-force lockout and stolen-token detection built in.",
  },
];

/** Split screen: brand story on the left (large screens), the form on the right. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden border-r border-white/[0.06] lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <Aurora />
        <Logo className="relative" />

        <div className="relative max-w-lg">
          <p className="animate-in text-iris-soft/80 mb-6 text-xs font-medium tracking-[0.25em] uppercase">
            The AI workspace for companies
          </p>
          <h2
            className="animate-in font-display text-[clamp(2.75rem,4.2vw,4.25rem)] leading-[1.02] tracking-tight text-white"
            style={delay(80)}
          >
            Every answer your company has,{" "}
            <em className="text-aurora pr-1">one question away.</em>
          </h2>
          <ul className="mt-12 space-y-6">
            {promises.map(({ icon: Icon, title, text }, i) => (
              <li
                key={title}
                className="animate-in flex gap-4"
                style={delay(200 + i * 90)}
              >
                <span className="glass text-iris-soft grid size-10 shrink-0 place-items-center rounded-xl">
                  <Icon className="size-[18px]" />
                </span>
                <div>
                  <p className="text-[15px] font-medium text-white">{title}</p>
                  <p className="text-sm text-zinc-400">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-zinc-500">
          © {2026} CharikaIA · Built in Tunisia, for teams everywhere.
        </p>
      </aside>

      {/* Form panel */}
      <main className="relative flex flex-col px-5 py-8 sm:px-10">
        <Aurora intensity="soft" className="lg:hidden" />
        <div className="relative lg:hidden">
          <Logo />
        </div>
        <div className="relative mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-10">
          {children}
        </div>
      </main>
    </div>
  );
}
