import type {
  EmailCandidate,
  EmailDraft,
  Match,
  Person,
  Startup,
  User,
} from "@prisma/client";
import type {
  DraftView,
  EmailCandidateView,
  GroundedFact,
  MatchReason,
  MatchView,
  PersonView,
  ProfileData,
  StartupView,
} from "./types";
import { parseJson } from "./utils";

export function toStartupView(startup: Startup): StartupView {
  return {
    id: startup.id,
    slug: startup.slug,
    name: startup.name,
    domain: startup.domain,
    sector: startup.sector,
    subSector: startup.subSector,
    stage: startup.stage,
    city: startup.city,
    foundedYear: startup.foundedYear,
    employeeRange: startup.employeeRange,
    description: startup.description,
    tags: parseJson<string[]>(startup.tags, []),
    website: startup.website,
    careersUrl: startup.careersUrl,
    sourceUrl: startup.sourceUrl,
    sourceName: startup.sourceName,
    lastVerifiedAt: startup.lastVerifiedAt.toISOString(),
  };
}

export function toEmailCandidateView(
  candidate: EmailCandidate,
): EmailCandidateView {
  return {
    id: candidate.id,
    address: candidate.address,
    pattern: candidate.pattern,
    status: candidate.status,
    confidence: candidate.confidence,
    provider: candidate.provider,
    checkedAt: candidate.checkedAt?.toISOString() ?? null,
  };
}

type PersonWithRelations = Person & {
  startup: Startup;
  emailCandidates?: EmailCandidate[];
};

export function toPersonView(person: PersonWithRelations): PersonView {
  return {
    id: person.id,
    slug: person.slug,
    name: person.name,
    role: person.role,
    bio: person.bio,
    linkedinUrl: person.linkedinUrl,
    education: parseJson<string[]>(person.education, []),
    priorCompanies: parseJson<string[]>(person.priorCompanies, []),
    skills: parseJson<string[]>(person.skills, []),
    interests: parseJson<string[]>(person.interests, []),
    languages: parseJson<string[]>(person.languages, []),
    hometown: person.hometown,
    sourceUrl: person.sourceUrl,
    lastVerifiedAt: person.lastVerifiedAt.toISOString(),
    startup: toStartupView(person.startup),
    emailCandidates: person.emailCandidates?.map(toEmailCandidateView),
  };
}

type MatchWithPerson = Match & {
  person: Person & {
    startup: Startup;
    emailCandidates?: EmailCandidate[];
  };
};

export function toMatchView(match: MatchWithPerson): MatchView {
  return {
    id: match.id,
    score: match.score,
    connection: match.connection,
    reasons: parseJson<MatchReason[]>(match.reasons, []),
    breakdown: parseJson<Record<string, number>>(match.breakdown, {}),
    person: toPersonView(match.person),
  };
}

export function profileFromUser(user: User): ProfileData {
  return {
    name: user.name ?? "",
    email: user.email ?? "",
    headline: user.headline ?? "",
    location: user.location ?? "",
    hometown: user.hometown ?? "",
    summary: user.summary ?? "",
    links: parseJson<Record<string, string>>(user.links, {}),
    education: parseJson<string[]>(user.education, []),
    experiences: parseJson<ProfileData["experiences"]>(user.experiences, []),
    projects: parseJson<ProfileData["projects"]>(user.projects, []),
    skills: parseJson<string[]>(user.skills, []),
    interests: parseJson<string[]>(user.interests, []),
    languages: parseJson<string[]>(user.languages, []),
    schools: parseJson<string[]>(user.schools, []),
    answers: parseJson<Record<string, string>>(user.answers, {}),
    targetRoles: parseJson<string[]>(user.targetRoles, []),
    targetSectors: parseJson<string[]>(user.targetSectors, []),
    targetCities: parseJson<string[]>(user.targetCities, []),
    targetStages: parseJson<string[]>(user.targetStages, []),
  };
}

export function profileToUserFields(profile: ProfileData) {
  return {
    name: profile.name,
    email: profile.email,
    headline: profile.headline,
    location: profile.location,
    hometown: profile.hometown,
    summary: profile.summary,
    links: JSON.stringify(profile.links ?? {}),
    education: JSON.stringify(profile.education ?? []),
    experiences: JSON.stringify(profile.experiences ?? []),
    projects: JSON.stringify(profile.projects ?? []),
    skills: JSON.stringify(profile.skills ?? []),
    interests: JSON.stringify(profile.interests ?? []),
    languages: JSON.stringify(profile.languages ?? []),
    schools: JSON.stringify(profile.schools ?? []),
    answers: JSON.stringify(profile.answers ?? {}),
    targetRoles: JSON.stringify(profile.targetRoles ?? []),
    targetSectors: JSON.stringify(profile.targetSectors ?? []),
    targetCities: JSON.stringify(profile.targetCities ?? []),
    targetStages: JSON.stringify(profile.targetStages ?? []),
    onboardingComplete: true,
  };
}

type DraftWithPerson = EmailDraft & {
  person: Person & {
    startup: Startup;
    emailCandidates?: EmailCandidate[];
  };
};

export function toDraftView(draft: DraftWithPerson): DraftView {
  return {
    id: draft.id,
    subject: draft.subject,
    body: draft.body,
    connectionSentence: draft.connectionSentence,
    groundedFacts: parseJson<GroundedFact[]>(draft.groundedFacts, []),
    status: draft.status,
    model: draft.model,
    editedByUser: draft.editedByUser,
    testPreviewUrl: draft.testPreviewUrl,
    intendedRecipient: draft.intendedRecipient,
    updatedAt: draft.updatedAt.toISOString(),
    person: toPersonView(draft.person),
  };
}
