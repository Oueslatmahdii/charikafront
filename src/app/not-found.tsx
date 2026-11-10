import { Compass } from "lucide-react";

import { Aurora } from "@/components/brand/aurora";
import { Logo } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-5">
      <Aurora intensity="soft" />
      <div className="relative text-center">
        <Logo className="mb-12" />
        <p className="font-display text-aurora text-[9rem] leading-none">404</p>
        <h1 className="mt-4 text-2xl font-medium text-white">
          This page drifted out of orbit.
        </h1>
        <p className="mt-2 text-zinc-400">
          The link may be broken, or the page may have moved.
        </p>
        <ButtonLink
          href="/"
          className="mt-8"
          icon={<Compass className="size-4" />}
        >
          Back to home
        </ButtonLink>
      </div>
    </main>
  );
}
