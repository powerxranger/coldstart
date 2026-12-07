import { ArrowUpRight, Check, Mail, ShieldCheck } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScoreDial } from "@/components/ui/score-dial";

export function HeroMatchCard() {
  return (
    <div className="surface-strong relative rounded-[22px] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="eyebrow text-saffron">Top match · demo</div>
          <div className="mt-1 font-serif text-[26px] leading-tight text-ink">Paras Chopra</div>
          <div className="mt-0.5 text-[12.5px] text-ink/55">
            Founder &amp; Chairman · Wingify
          </div>
        </div>
        <ScoreDial score={91} showLabel />
      </div>

      <div className="mt-5 flex flex-wrap gap-1.5">
        <Badge variant="forest">Same campus · DTU</Badge>
        <Badge variant="saffron">AI</Badge>
        <Badge variant="sage">SaaS</Badge>
        <Badge variant="outline">Delhi</Badge>
      </div>

      <div className="mt-5 rounded-xl border border-forest/10 bg-forest/[0.035] p-3.5">
        <div className="eyebrow mb-1.5 text-forest/50">The one grounded line</div>
        <p className="text-[13.5px] leading-relaxed text-ink/80">
          “We&apos;re both DTU alumni; I spend most of my time building AI
          products.”
        </p>
      </div>

      <div className="mt-4 rounded-xl border border-ink/10 bg-[#fffdf7]">
        <div className="flex items-center gap-2 border-b border-ink/8 px-3.5 py-2.5 text-[11px] text-ink/50">
          <Mail className="h-3.5 w-3.5" />
          <span className="truncate">[TEST] DTU &apos;26 → Wingify: a question about</span>
        </div>
        <div className="space-y-1.5 px-3.5 py-3">
          <div className="h-1.5 w-[86%] rounded-full bg-ink/10" />
          <div className="h-1.5 w-[72%] rounded-full bg-ink/10" />
          <div className="h-1.5 w-[91%] rounded-full bg-marigold/45" />
          <div className="h-1.5 w-[64%] rounded-full bg-ink/10" />
        </div>
        <div className="flex items-center justify-between border-t border-ink/8 px-3.5 py-2 text-[10px] text-ink/40">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3 w-3" /> test-only
          </span>
          <span className="inline-flex items-center gap-1 text-forest">
            open draft <ArrowUpRight className="h-3 w-3" />
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 text-[10.5px] text-ink/40">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-sage" />
          email pattern: mx-valid · 78%
        </span>
        <span className="inline-flex items-center gap-1 text-forest/70">
          <Check className="h-3 w-3" /> source attached
        </span>
      </div>
    </div>
  );
}
