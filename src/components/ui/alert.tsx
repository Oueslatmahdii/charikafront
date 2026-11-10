import { CircleAlert, CircleCheck, Info } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

type Tone = "error" | "success" | "info";

const tones: Record<Tone, { box: string; icon: ReactNode }> = {
  error: {
    box: "border-rose-400/25 bg-rose-500/[0.08] text-rose-100",
    icon: <CircleAlert className="size-[18px] text-rose-300" />,
  },
  success: {
    box: "border-mint/25 bg-mint/[0.07] text-teal-50",
    icon: <CircleCheck className="text-mint size-[18px]" />,
  },
  info: {
    box: "border-iris/25 bg-iris/[0.08] text-indigo-50",
    icon: <Info className="text-iris-soft size-[18px]" />,
  },
};

export function Alert({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: Tone;
  title?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "animate-in flex gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed",
        tones[tone].box,
        className,
      )}
    >
      <span className="mt-0.5 shrink-0">{tones[tone].icon}</span>
      <div>
        {title && <p className="font-medium text-white">{title}</p>}
        {children && (
          <div className={cn(title && "mt-0.5 opacity-85")}>{children}</div>
        )}
      </div>
    </div>
  );
}
