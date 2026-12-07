import type { MatchReason, PersonView, ProfileData } from "./types";
import {
  cityKey,
  clamp,
  cosineSimilarity,
  lowerFirst,
  normalize,
  schoolKey,
} from "./utils";

const GENERIC = new Set(
  "products product internet applications application software tools tool engineering engineer building platform company india startup startups technology tech business work working experience".split(
    " ",
  ),
);

function meaningfulTokens(value: string) {
  return normalize(value)
    .replace(/[^a-z0-9+#. ]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 1 && !GENERIC.has(token));
}

function overlap(a: string[], b: string[]) {
  const setB = new Set(b.flatMap(meaningfulTokens));
  const hits = new Set<string>();
  for (const value of a) {
    for (const token of meaningfulTokens(value)) {
      if (setB.has(token)) hits.add(token);
    }
  }
  return Array.from(hits);
}

function topKeywords(a: string, b: string, limit = 3) {
  const count = new Map<string, number>();
  const tokensB = new Set(meaningfulTokens(b));
  for (const token of meaningfulTokens(a)) {
    if (tokensB.has(token)) count.set(token, (count.get(token) ?? 0) + 1);
  }
  return Array.from(count.entries())
    .sort((x, y) => y[1] - x[1] || y[0].length - x[0].length)
    .slice(0, limit)
    .map(([token]) => token);
}

function niceToken(token: string | undefined) {
  if (!token) return null;
  const labels: Record<string, string> = {
    ai: "AI",
    saas: "SaaS",
    api: "APIs",
    llm: "LLMs",
    d2c: "D2C",
    ev: "EVs",
    upi: "UPI",
    qsr: "QSR",
  };
  return labels[token] ?? token;
}

function profileText(profile: ProfileData) {
  return [
    profile.headline,
    profile.summary,
    ...profile.skills,
    ...profile.interests,
    ...profile.targetSectors,
    ...profile.experiences.flatMap((exp) => [
      exp.company,
      exp.role,
      ...(exp.bullets ?? []),
    ]),
    ...profile.projects.flatMap((project) => [
      project.name,
      project.description ?? "",
      ...(project.stack ?? []),
    ]),
  ].join(" ");
}

function personText(person: PersonView) {
  return [
    person.role,
    person.bio ?? "",
    ...person.skills,
    ...person.interests,
    ...person.priorCompanies,
    person.startup.description,
    person.startup.sector,
    person.startup.subSector ?? "",
    ...person.startup.tags,
  ].join(" ");
}

export type ComputedMatch = {
  score: number;
  connection: string;
  reasons: MatchReason[];
  breakdown: Record<string, number>;
};

export function computeMatch(
  profile: ProfileData,
  person: PersonView,
): ComputedMatch {
  const reasons: MatchReason[] = [];
  const breakdown: Record<string, number> = {};

  const profileSchoolKeys = [...profile.schools, ...profile.education]
    .map(schoolKey)
    .filter(Boolean);
  const personSchoolKeys = person.education.map(schoolKey);
  const campusKey = profileSchoolKeys.find((key) => personSchoolKeys.includes(key));
  let campus = 0;
  if (campusKey) {
    campus = 30;
    const matchedSchool =
      person.education.find((item) => schoolKey(item) === campusKey) ??
      profile.schools[0] ??
      profile.education[0];
    reasons.push({
      kind: "campus",
      label: "Same campus",
      detail: `You both studied at ${matchedSchool.split("·")[0].trim()}.`,
      weight: 30,
    });
  }
  breakdown.campus = campus;

  const profileCompanies = profile.experiences.map((exp) => normalize(exp.company));
  const sharedCompany = person.priorCompanies.find((company) =>
    profileCompanies.includes(normalize(company)),
  );
  let company = 0;
  if (sharedCompany) {
    company = 20;
    reasons.push({
      kind: "company",
      label: "Shared company",
      detail: `You've both spent time at ${sharedCompany}.`,
      weight: 20,
    });
  }
  breakdown.company = company;

  const targetSectors = [...profile.targetSectors, ...profile.interests];
  const sectorExact = targetSectors.some(
    (sector) =>
      normalize(sector) === normalize(person.startup.sector) ||
      normalize(sector) === normalize(person.startup.subSector ?? ""),
  );
  const sectorOverlap = overlap(targetSectors, [
    person.startup.sector,
    person.startup.subSector ?? "",
    ...person.startup.tags,
    ...person.interests,
  ]);
  let sector = 0;
  if (sectorExact) sector = 14;
  else if (sectorOverlap.length) sector = Math.min(10, 5 + sectorOverlap.length * 2);
  if (sector > 0) {
    reasons.push({
      kind: "sector",
      label: "Shared focus",
      detail: `${person.startup.name} works on ${(
        person.startup.subSector ?? person.startup.sector
      ).toLowerCase()}, which overlaps with your interest in ${niceToken(sectorOverlap[0]) ?? person.startup.sector.toLowerCase()}.`,
      weight: sector,
    });
  }
  breakdown.sector = sector;

  const skillOverlap = overlap(
    [...profile.skills, ...profile.interests],
    [...person.skills, ...person.interests, ...person.startup.tags],
  );
  const skills = Math.min(12, skillOverlap.length * 4);
  if (skills > 0) {
    reasons.push({
      kind: "skills",
      label: "Skill overlap",
      detail: `Your work with ${skillOverlap.slice(0, 3).join(", ")} shows up in their public focus.`,
      weight: skills,
    });
  }
  breakdown.skills = skills;

  const profileHometown = cityKey(profile.hometown || profile.location);
  const personHometown = cityKey(person.hometown);
  let hometown = 0;
  if (profileHometown && personHometown && profileHometown === personHometown) {
    hometown = 8;
    reasons.push({
      kind: "hometown",
      label: "Same hometown",
      detail: `You both have roots in ${person.hometown ?? profile.hometown}.`,
      weight: 8,
    });
  }
  breakdown.hometown = hometown;

  const cityTargets = profile.targetCities.map(cityKey);
  const startupCity = cityKey(person.startup.city);
  const city =
    cityTargets.includes(startupCity) || startupCity === cityKey(profile.location)
      ? 4
      : 0;
  if (city) {
    reasons.push({
      kind: "city",
      label: "City fit",
      detail: `${person.startup.name} is based in ${person.startup.city}, one of your target cities.`,
      weight: 4,
    });
  }
  breakdown.city = city;

  const sharedLanguages = person.languages.filter((language) =>
    profile.languages.some((item) => normalize(item) === normalize(language)),
  );
  const language = sharedLanguages.length ? 4 : 0;
  if (language) {
    reasons.push({
      kind: "language",
      label: "Shared language",
      detail: `You can open the conversation in ${sharedLanguages.join(" or ")}.`,
      weight: 4,
    });
  }
  breakdown.language = language;

  const role = /founder|ceo|cto|coo|chair|chief/i.test(person.role) ? 3 : 0;
  if (role) {
    reasons.push({
      kind: "role",
      label: "Decision-maker",
      detail: `${person.role} — the right level to ask about the kind of role you want.`,
      weight: 3,
    });
  }
  breakdown.role = role;

  const stage = profile.targetStages.some(
    (target) => normalize(target) === normalize(person.startup.stage),
  )
    ? 3
    : 0;
  if (stage) {
    reasons.push({
      kind: "stage",
      label: "Stage fit",
      detail: `${person.startup.name} is at ${person.startup.stage.toLowerCase()} stage, which fits your filter.`,
      weight: 3,
    });
  }
  breakdown.stage = stage;

  const cosine = cosineSimilarity(profileText(profile), personText(person));
  const adjacency = Math.round(cosine * 100) / 10;
  breakdown.adjacency = adjacency;
  if (cosine >= 0.18) {
    const keywords = topKeywords(profileText(profile), personText(person));
    reasons.push({
      kind: "adjacency",
      label: "Adjacent thinking",
      detail: keywords.length
        ? `Your work and ${person.startup.name}'s public language overlap around ${keywords.map((keyword) => niceToken(keyword)).join(", ")}.`
        : `Your experience and ${person.startup.name}'s public work share language and themes.`,
      weight: adjacency,
    });
  }

  const raw = Object.values(breakdown).reduce((sum, value) => sum + value, 0);
  const score = clamp(Math.round((52 + raw * 0.53) * 10) / 10, 50, 98);

  return {
    score,
    connection: buildConnection(profile, person, campus > 0, sector > 0),
    reasons: reasons.sort((a, b) => b.weight - a.weight).slice(0, 4),
    breakdown,
  };
}

function buildConnection(
  profile: ProfileData,
  person: PersonView,
  sameCampus: boolean,
  sameSector: boolean,
) {
  const focus = (() => {
    const raw =
      profile.interests[0] ??
      profile.targetSectors[0] ??
      "AI products";
    return lowerFirst(raw);
  })();

  if (sameCampus) {
    const school =
      profile.schools[0]?.replace(/\s*\(.*?\)\s*/g, "").trim() || "college";
    const shortSchool = /delhi technological/i.test(school) ? "DTU" : school;
    if (sameSector) {
      return `We're both ${shortSchool} alumni; I spend most of my time building ${focus}.`;
    }
    return `We're both ${shortSchool} alumni; I have been following ${person.startup.name}'s work in ${(
      person.startup.subSector ?? person.startup.sector
    ).toLowerCase()}.`;
  }

  if (sameSector) {
    return `I've spent the last year building ${focus}, which is exactly the space ${person.startup.name} is shaping.`;
  }

  const companyOverlap = person.priorCompanies.find((company) =>
    profile.experiences.some((exp) => normalize(exp.company) === normalize(company)),
  );
  if (companyOverlap) {
    return `We've both spent time at ${companyOverlap}, and I'm now building ${focus}.`;
  }

  const hometown = cityKey(person.hometown);
  if (hometown && hometown === cityKey(profile.hometown || profile.location)) {
    return `We're both from ${person.hometown ?? profile.hometown} originally, and I'm now building ${focus}.`;
  }

  const tag = person.startup.tags[0] ?? person.startup.sector.toLowerCase();
  return `I've been following ${person.startup.name}'s work on ${tag} and wanted to reach out directly.`;
}
