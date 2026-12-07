import type { ProfileData } from "./types";

export type ProfileCheck = {
  key: string;
  label: string;
  hint: string;
  done: boolean;
  weight: number;
};

export function profileChecks(profile: ProfileData): ProfileCheck[] {
  return [
    {
      key: "name",
      label: "Name and contact",
      hint: "So the email can be signed by a person.",
      done: Boolean(profile.name && profile.email),
      weight: 12,
    },
    {
      key: "headline",
      label: "One-line headline",
      hint: "The first thing the draft uses to introduce you.",
      done: Boolean(profile.headline),
      weight: 12,
    },
    {
      key: "education",
      label: "Education",
      hint: "Unlocks campus matches at DTU, IITs, BITS and more.",
      done: profile.education.length > 0 || profile.schools.length > 0,
      weight: 18,
    },
    {
      key: "experience",
      label: "A proof point",
      hint: "A role, internship or project with a concrete outcome.",
      done:
        profile.experiences.some((experience) => (experience.bullets ?? []).length > 0) ||
        profile.projects.some((project) => Boolean(project.description)),
      weight: 20,
    },
    {
      key: "skills",
      label: "Skills",
      hint: "Used for skill-overlap ranking and the email's credibility.",
      done: profile.skills.length >= 3,
      weight: 12,
    },
    {
      key: "interests",
      label: "Interests and sectors",
      hint: "Tell the ranker which startup themes to weight.",
      done: profile.interests.length > 0 && profile.targetSectors.length > 0,
      weight: 12,
    },
    {
      key: "targets",
      label: "Target cities and stages",
      hint: "Adds city and stage reasons to the top of your list.",
      done: profile.targetCities.length > 0 && profile.targetStages.length > 0,
      weight: 8,
    },
    {
      key: "links",
      label: "A portfolio or LinkedIn",
      hint: "Optional, but makes the signature worth clicking.",
      done: Object.values(profile.links ?? {}).some(Boolean),
      weight: 6,
    },
  ];
}

export function profileCompleteness(profile: ProfileData) {
  const checks = profileChecks(profile);
  const total = checks.reduce((sum, check) => sum + check.weight, 0);
  const earned = checks.reduce(
    (sum, check) => sum + (check.done ? check.weight : 0),
    0,
  );
  return {
    checks,
    percent: Math.round((earned / total) * 100),
    missing: checks.filter((check) => !check.done),
  };
}
