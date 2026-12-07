import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { ConfidenceBadge } from "@/components/ui/confidence-badge";
import { ScoreDial } from "@/components/ui/score-dial";
import type { MatchView } from "@/lib/types";
import { cn } from "@/lib/utils";

export function bestCandidate(match: MatchView) {
  return [...(match.person.emailCandidates ?? [])].sort(
    (a, b) => b.confidence - a.confidence,
  )[0];
}

export function MatchCard({
  match,
  featured = false,
  className,
}: {
  match: MatchView;
  featured?: boolean;
  className?: string;
}) {
  const candidate = bestCandidate(match);
  const initialsReasons = match.reasons.slice(0, 3);

  if (featured) {
    return (
      <div
        className={cn(
          "grain relative overflow-hidden rounded-2xl bg-forest p-5 text-paper sm:p-6",
          className,
        )}
      >
        <div className="pointer-events-none absolute inset-0 dot-grid opacity-[0.14]" />
        <div className="relative z-10">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <Avatar name={match.person.name} size="lg" className="ring-paper/20" />
              <div>
                <div className="font-serif text-[25px] leading-tight text-paper">
                  {match.person.name}
                </div>
                <div className="mt-0.5 text-[12px] text-paper/55">
                  {match.person.role} · {match.person.startup.name}
                </div>
                <div className="mt-1 flex items-center gap-1 text-[10.5px] text-paper/35">
                  <MapPin className="h-3 w-3" /> {match.person.startup.city}
                </div>
              </div>
            </div>
            <div className="[&_span]:bg-forest [&_span]:text-paper">
              <ScoreDial score={match.score} size="md" />
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-paper/10 bg-paper/[0.045] p-3.5">
            <div className="eyebrow mb-1.5 text-marigold/80">Why you</div>
            <p className="text-[13px] leading-relaxed text-paper/75">
              “{match.connection}”
            </p>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {initialsReasons.map((reason, index) => (
              <span
                key={`${reason.kind}-${index}`}
                className="rounded-full border border-paper/12 px-2.5 py-1 text-[10.5px] text-paper/55"
              >
                {reason.label}
              </span>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-paper/10 pt-4">
            <div className="flex items-center gap-2 text-[10px] text-paper/40">
              {candidate ? (
                <ConfidenceBadge
                  status={candidate.status}
                  confidence={candidate.confidence}
                  className="border-paper/15 bg-paper/5 text-paper/60 [&_span:first-child]:bg-marigold"
                />
              ) : null}
              <span className="hidden sm:inline">test-only sending</span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={`/people/${match.person.slug}`}
                className="rounded-lg border border-paper/15 px-3 py-2 text-[11.5px] font-medium text-paper/75 transition-colors hover:border-paper/30 hover:text-paper"
              >
                View profile
              </Link>
              <Link
                href={`/people/${match.person.slug}/compose`}
                className="inline-flex items-center gap-1 rounded-lg bg-marigold px-3 py-2 text-[11.5px] font-semibold text-forest transition-colors hover:bg-[#f4c064]"
              >
                Open draft <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("surface card-lift relative rounded-2xl p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={match.person.name} />
          <div className="min-w-0">
            <Link
              href={`/people/${match.person.slug}`}
              className="block truncate font-serif text-[21px] leading-tight text-ink hover:text-saffron"
            >
              {match.person.name}
            </Link>
            <div className="mt-0.5 truncate text-[11.5px] text-ink/50">
              {match.person.role} · {match.person.startup.name}
            </div>
          </div>
        </div>
        <ScoreDial score={match.score} size="sm" />
      </div>

      <p className="mt-4 line-clamp-2 text-[12.5px] leading-relaxed text-ink/60">
        “{match.connection}”
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {initialsReasons.slice(0, 3).map((reason) => (
          <span
            key={reason.kind}
            className="rounded-full border border-ink/10 bg-ink/[0.025] px-2 py-0.5 text-[10px] text-ink/50"
          >
            {reason.label}
          </span>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-ink/8 pt-3">
        {candidate ? (
          <ConfidenceBadge
            status={candidate.status}
            confidence={candidate.confidence}
            className="text-[10px]"
          />
        ) : (
          <span className="text-[10px] text-ink/35">No email guess yet</span>
        )}
        <Link
          href={`/people/${match.person.slug}`}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-forest hover:text-saffron"
        >
          Profile <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
