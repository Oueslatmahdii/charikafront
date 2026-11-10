import { FileText, Search, Sparkles } from "lucide-react";

/**
 * A static, illustrative preview of the AI assistant (planned for a later
 * phase). Clearly labelled as a preview — nothing here is functional yet.
 */
export function ProductPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[560px]">
      <div
        aria-hidden="true"
        className="absolute -inset-10 rounded-[40px] bg-[radial-gradient(closest-side,rgb(139_124_246/0.35),transparent)] blur-2xl"
      />
      <figure
        className="glass animate-float relative overflow-hidden rounded-[28px]"
        aria-label="Preview of the upcoming AI assistant"
      >
        {/* Window chrome */}
        <div className="flex items-center gap-2 border-b border-white/[0.06] px-5 py-3.5">
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="size-2.5 rounded-full bg-white/15" />
          <span className="ml-3 inline-flex items-center gap-1.5 rounded-md bg-white/[0.04] px-2.5 py-1 text-[11px] text-zinc-500">
            <Search className="size-3" /> Ask Acme Logistics…
          </span>
          <span className="border-iris/30 bg-iris/10 text-iris-soft ml-auto rounded-full border px-2 py-0.5 text-[10px] font-medium tracking-wide uppercase">
            Preview
          </span>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          {/* Question */}
          <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-md bg-white/[0.07] px-4 py-3 text-sm text-zinc-100">
            What notice do enterprise clients need to give before cancelling?
          </div>

          {/* Answer */}
          <div className="flex gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[conic-gradient(from_200deg,#c9c1ff,#e98bf5,#8ff3e1,#c9c1ff)] text-[#120b24]">
              <Sparkles className="size-4" />
            </span>
            <div className="min-w-0 space-y-3 text-sm leading-relaxed text-zinc-300">
              <p>
                Enterprise agreements require{" "}
                <span className="font-medium text-white">
                  60 days&apos; written notice
                </span>{" "}
                before the renewal date. Shorter notice is possible only with a
                signed amendment from Legal.
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  ["MSA_Enterprise_2026.pdf", "p. 12"],
                  ["Sales_Playbook.docx", "§ 4.2"],
                ].map(([file, where]) => (
                  <span
                    key={file}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] text-zinc-400"
                  >
                    <FileText className="text-mint size-3" />
                    {file}
                    <span className="text-zinc-600">·</span>
                    <span className="text-zinc-300">{where}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Typing indicator */}
          <div className="flex items-center gap-2 pl-11 text-[11px] text-zinc-500">
            <span className="flex gap-1">
              <span className="bg-iris-soft size-1.5 animate-pulse rounded-full" />
              <span className="bg-orchid size-1.5 animate-pulse rounded-full [animation-delay:150ms]" />
              <span className="bg-mint size-1.5 animate-pulse rounded-full [animation-delay:300ms]" />
            </span>
            Answers cite the exact page they come from
          </div>
        </div>
      </figure>
    </div>
  );
}
