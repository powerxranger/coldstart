export type EducationItem = string;

export type ExperienceItem = {
  company: string;
  role: string;
  period?: string;
  location?: string;
  bullets?: string[];
};

export type ProjectItem = {
  name: string;
  description?: string;
  link?: string;
  stack?: string[];
};

export type ProfileData = {
  name: string;
  email: string;
  headline: string;
  location: string;
  hometown: string;
  summary: string;
  links: Record<string, string>;
  education: EducationItem[];
  experiences: ExperienceItem[];
  projects: ProjectItem[];
  skills: string[];
  interests: string[];
  languages: string[];
  schools: string[];
  answers: Record<string, string>;
  targetRoles: string[];
  targetSectors: string[];
  targetCities: string[];
  targetStages: string[];
};

export type StartupView = {
  id: string;
  slug: string;
  name: string;
  domain: string;
  sector: string;
  subSector: string | null;
  stage: string;
  city: string;
  foundedYear: number | null;
  employeeRange: string | null;
  description: string;
  tags: string[];
  website: string;
  careersUrl: string | null;
  sourceUrl: string;
  sourceName: string;
  lastVerifiedAt: string;
};

export type EmailCandidateView = {
  id: string;
  address: string;
  pattern: string;
  status: string;
  confidence: number;
  provider: string | null;
  checkedAt: string | null;
};

export type PersonView = {
  id: string;
  slug: string;
  name: string;
  role: string;
  bio: string | null;
  linkedinUrl: string | null;
  education: string[];
  priorCompanies: string[];
  skills: string[];
  interests: string[];
  languages: string[];
  hometown: string | null;
  sourceUrl: string;
  lastVerifiedAt: string;
  startup: StartupView;
  emailCandidates?: EmailCandidateView[];
};

export type MatchReason = {
  kind: string;
  label: string;
  detail: string;
  weight: number;
};

export type MatchView = {
  id: string;
  score: number;
  connection: string;
  reasons: MatchReason[];
  breakdown: Record<string, number>;
  person: PersonView;
};

export type GroundedFact = {
  label: string;
  value: string;
};

export type DraftView = {
  id: string;
  subject: string;
  body: string;
  connectionSentence: string | null;
  groundedFacts: GroundedFact[];
  status: string;
  model: string | null;
  editedByUser: boolean;
  testPreviewUrl: string | null;
  intendedRecipient: string | null;
  updatedAt: string;
  person: PersonView;
};

export type EmailDraftContent = {
  subject: string;
  body: string;
  connectionSentence: string;
  groundedFacts: GroundedFact[];
  usedSignalIds: string[];
  model: string | null;
};
