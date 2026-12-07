import Link from "next/link";
import { ArrowRight, SlidersHorizontal, Sparkles, Users } from "lucide-react";
import { MatchCard } from "@/components/match-card";
import { PeopleFilters } from "@/components/people/people-filters";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { profileFromUser, toMatchView } from "@/lib/serialize";
import { normalize } from "@/lib/utils";
import type { MatchView } from "@/lib/types";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 24;

function getParam(
  params: Record<string, string | string[] | undefined>,
  key: string,
) {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

function counted(values: string[]) {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return Array.from(counts.entries())
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}

export default async function PeoplePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getSessionUser();
  if (!user) return null;
  const params = await searchParams;

  const query = normalize(getParam(params, "q"));
  const sector = getParam(params, "sector") ?? "";
  const city = getParam(params, "city") ?? "";
  const stage = getParam(params, "stage") ?? "";
  const signal = getParam(params, "signal") ?? "";
  const sort = getParam(params, "sort") ?? "score";
  const requestedPage = Number(getParam(params, "page") ?? "1");

  const matches = await prisma.match.findMany({
    where: { userId: user.id },
    orderBy: { score: "desc" },
    include: { person: { include: { startup: true, emailCandidates: true } } },
  });
  const profile = profileFromUser(user);
  const all = matches.map(toMatchView);

  const filtered = all.filter((match) => {
    if (sector && match.person.startup.sector !== sector) return false;
    if (city && match.person.startup.city !== city) return false;
    if (stage && match.person.startup.stage !== stage) return false;
    if (signal && !match.reasons.some((reason) => reason.kind === signal)) return false;
    if (!query) return true;
    const haystack = normalize(
      [
        match.person.name,
        match.person.role,
        match.person.startup.name,
        match.person.startup.sector,
        match.person.startup.subSector ?? "",
        match.person.startup.city,
        match.person.startup.description,
        ...match.person.startup.tags,
        ...match.person.skills,
        ...match.person.interests,
        ...match.person.priorCompanies,
      ].join(" "),
    );
    return query
      .split(/\s+/)
      .filter(Boolean)
      .every((token) => haystack.includes(token));
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sort === "name") return a.person.name.localeCompare(b.person.name);
    if (sort === "company")
      return a.person.startup.name.localeCompare(b.person.startup.name);
    return b.score - a.score;
  });

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number.isFinite(requestedPage) ? requestedPage : 1), totalPages);
  const slice = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const isDefaultView =
    !query && !sector && !city && !stage && !signal && sort === "score" && page === 1;
  const featured = isDefaultView ? slice[0] : undefined;
  const cards: MatchView[] = isDefaultView ? slice.slice(1) : slice;

  function pageHref(nextPage: number) {
    const sp = new URLSearchParams();
    if (query) sp.set("q", query);
    if (sector) sp.set("sector", sector);
    if (city) sp.set("city", city);
    if (stage) sp.set("stage", stage);
    if (signal) sp.set("signal", signal);
    if (sort !== "score") sp.set("sort", sort);
    if (nextPage > 1) sp.set("page", String(nextPage));
    const suffix = sp.toString();
    return suffix ? `/people?${suffix}` : "/people";
  }

  const strongCount = all.filter((match) => match.score >= 85).length;
  const campusCount = all.filter((match) =>
    match.reasons.some((reason) => reason.kind === "campus"),
  ).length;
  const filterCount = [query, sector, city, stage, signal].filter(Boolean).length;

  if (!profile.name) {
    return (
      <div>
        <PageHeader
          eyebrow="The graph"
          title="Founders, ranked against you."
          description="Add your profile first. The ranking is only as honest as the facts it has about you."
        />
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="Your profile is empty"
          description="Upload a CV or add a few details. Coldstart will rank all 107 founders in under a second."
          action={
            <Link href="/profile" className={buttonStyles({})}>
              Add your CV <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow={`The graph · ${all.length} founders ranked`}
        title="Founders, ranked against you."
        description="Every card carries the reasons behind its position. Filter by the signals you can actually act on, then read the profile before writing."
        actions={
          <>
            <Badge variant="forest" className="h-8 px-3">
              {strongCount} strong fits
            </Badge>
            <Badge variant="saffron" className="h-8 px-3">
              {campusCount} campus ties
            </Badge>
          </>
        }
      />

      <PeopleFilters
        total={all.length}
        sectors={counted(all.map((match) => match.person.startup.sector))}
        cities={counted(all.map((match) => match.person.startup.city))}
        stages={counted(all.map((match) => match.person.startup.stage))}
      />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[12px] text-ink/45">
          Showing{" "}
          <span className="font-semibold text-ink/75">
            {sorted.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–
            {Math.min(page * PAGE_SIZE, sorted.length)}
          </span>{" "}
          of {sorted.length}
          {filterCount ? " filtered founders" : " founders"} · page {page} of {totalPages}
        </p>
        <div className="flex items-center gap-2 text-[11px] text-ink/40">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Sorted by {sort === "name" ? "name" : sort === "company" ? "startup" : "match score"}
        </div>
      </div>

      {featured ? (
        <div className="mt-4">
          <MatchCard match={featured} featured />
        </div>
      ) : null}

      {sorted.length ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((match) => (
            <MatchCard key={match.id} match={match} />
          ))}
        </div>
      ) : (
        <EmptyState
          className="mt-4"
          icon={<Sparkles className="h-5 w-5" />}
          title="No founder matches those filters"
          description="Try removing a filter or searching a broader term. The graph only contains Indian startups from the sourced sample."
          action={
            <Link href="/people" className={buttonStyles({ variant: "secondary" })}>
              Reset filters
            </Link>
          }
        />
      )}

      {totalPages > 1 ? (
        <div className="mt-8 flex items-center justify-center gap-2">
          {page > 1 ? (
            <Link
              href={pageHref(page - 1)}
              className="rounded-lg border border-ink/12 px-3 py-2 text-[12px] font-medium text-ink/60 hover:border-ink/30 hover:text-ink"
            >
              ← Previous
            </Link>
          ) : null}
          {Array.from({ length: totalPages }, (_, index) => index + 1)
            .filter(
              (value) =>
                value === 1 ||
                value === totalPages ||
                Math.abs(value - page) <= 1,
            )
            .map((value, index, values) => (
              <span key={value} className="flex items-center gap-2">
                {index > 0 && value - values[index - 1] > 1 ? (
                  <span className="text-ink/25">…</span>
                ) : null}
                <Link
                  href={pageHref(value)}
                  aria-current={value === page ? "page" : undefined}
                  className={
                    value === page
                      ? "flex h-9 w-9 items-center justify-center rounded-lg bg-forest text-[12px] font-semibold text-paper"
                      : "flex h-9 w-9 items-center justify-center rounded-lg border border-ink/10 text-[12px] text-ink/55 hover:border-ink/25 hover:text-ink"
                  }
                >
                  {value}
                </Link>
              </span>
            ))}
          {page < totalPages ? (
            <Link
              href={pageHref(page + 1)}
              className="rounded-lg border border-ink/12 px-3 py-2 text-[12px] font-medium text-ink/60 hover:border-ink/30 hover:text-ink"
            >
              Next →
            </Link>
          ) : null}
        </div>
      ) : null}

      <div className="mt-10 flex flex-col gap-2 rounded-2xl border border-ink/8 bg-cream/50 px-4 py-3 text-[11px] text-ink/45 sm:flex-row sm:items-center sm:justify-between">
        <span>
          Scores are relative, not a prediction of reply rate. The reasons matter more than the
          number.
        </span>
        <Link href="/data-health" className="font-medium text-forest hover:text-saffron">
          See how the data is verified →
        </Link>
      </div>
    </div>
  );
}
