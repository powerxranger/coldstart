import type { ProfileData } from "./types";

const SKILL_LIBRARY = [
  "Python",
  "TypeScript",
  "JavaScript",
  "React",
  "Next.js",
  "Node.js",
  "Express",
  "FastAPI",
  "Django",
  "Flask",
  "Java",
  "C++",
  "C",
  "Go",
  "Rust",
  "SQL",
  "PostgreSQL",
  "Postgres",
  "MySQL",
  "SQLite",
  "MongoDB",
  "Redis",
  "Prisma",
  "Supabase",
  "Firebase",
  "Kafka",
  "LangGraph",
  "LangChain",
  "RAG",
  "LLM",
  "LLM applications",
  "OpenAI API",
  "PyTorch",
  "TensorFlow",
  "Machine Learning",
  "NLP",
  "Computer Vision",
  "AWS",
  "GCP",
  "Docker",
  "Kubernetes",
  "Git",
  "GitHub Actions",
  "Linux",
  "Playwright",
  "Figma",
  "Tailwind CSS",
  "REST APIs",
  "GraphQL",
  "gRPC",
  "System Design",
];

const EMAIL_REGEX = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const URL_REGEX = /https?:\/\/[^\s)>\]]+/gi;

function cleanLine(line: string) {
  return line.replace(/^[•\-–—*\s]+/, "").trim();
}

const SECTION_HEADINGS = [
  "summary",
  "profile",
  "objective",
  "about",
  "contact",
  "links",
  "education",
  "academics",
  "experience",
  "work experience",
  "professional experience",
  "employment",
  "internships",
  "projects",
  "selected projects",
  "personal projects",
  "skills",
  "technical skills",
  "achievements",
  "awards",
  "certifications",
  "publications",
  "languages",
  "interests",
  "extracurricular",
  "activities",
  "volunteer",
  "positions of responsibility",
  "coursework",
];

function isHeading(line: string) {
  const raw = line.replace(/[:•|]/g, "").trim();
  if (!raw || raw.length > 44) return false;
  return SECTION_HEADINGS.some((name) =>
    new RegExp(`^${name}\\b`, "i").test(raw),
  );
}

function sectionRaw(text: string, names: string[]) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((line) =>
    names.some((name) => new RegExp(`^${name}\\b`, "i").test(line.trim())),
  );
  if (start === -1) return [];
  const result: string[] = [];
  for (let i = start + 1; i < lines.length; i += 1) {
    const line = lines[i]?.trim() ?? "";
    if (isHeading(line)) break;
    if (!line) continue;
    result.push(line);
  }
  return result;
}

function section(text: string, names: string[]) {
  return sectionRaw(text, names).map(cleanLine);
}

const PERIOD_REGEX =
  /((?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)?\s*(?:19|20)\d{2}\s*(?:[–—-]\s*(?:(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)?\s*(?:19|20)\d{2}|present|current))?)/i;

const ROLE_WORDS =
  /engineer|developer|intern|analyst|designer|founder|consultant|manager|lead|architect|scientist|researcher|marketer|operator|product/i;

function parseExperiences(text: string) {
  const lines = sectionRaw(text, [
    "experience",
    "work experience",
    "professional experience",
    "employment",
    "internships",
  ]);
  const experiences: ProfileData["experiences"] = [];
  let current: ProfileData["experiences"][number] | null = null;

  for (const rawLine of lines) {
    const line = cleanLine(rawLine);
    if (!line) continue;

    const isBullet = /^[•\-–—*]/.test(rawLine.trim());
    if (isBullet) {
      if (current && current.bullets!.length < 5) current.bullets!.push(line);
      continue;
    }

    if (!ROLE_WORDS.test(line)) continue;

    const period = line.match(PERIOD_REGEX)?.[1]?.trim() ?? "";
    const stripped = line
      .replace(period, " ")
      .replace(/[()]/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim();
    const parts = stripped
      .split(/\s+[—–|·]\s+|\s*,\s*|\s{2,}/)
      .map((part) => part.trim())
      .filter(Boolean);

    let role = "";
    let company = "";
    const roleIndex = parts.findIndex((part) => ROLE_WORDS.test(part));
    if (roleIndex >= 0) {
      role = parts[roleIndex];
      company = parts.filter((_, index) => index !== roleIndex).join(", ");
    } else if (parts.length >= 2) {
      company = parts[0];
      role = parts[1];
    } else {
      role = stripped;
    }

    if (!role) continue;
    current = { company, role, period, location: "", bullets: [] };
    experiences.push(current);
    if (experiences.length >= 6) break;
  }

  return experiences;
}

function parseProjects(text: string) {
  const lines = sectionRaw(text, [
    "projects",
    "selected projects",
    "personal projects",
  ]);
  const projects: ProfileData["projects"] = [];
  let current: ProfileData["projects"][number] | null = null;

  for (const rawLine of lines) {
    const line = cleanLine(rawLine);
    if (!line) continue;
    const split = line.match(/^(.{2,70}?)\s+[—–|:]\s+(.+)$/);
    if (split) {
      current = {
        name: split[1].trim(),
        description: split[2].trim(),
        link: line.match(URL_REGEX)?.[0] ?? "",
        stack: [],
      };
      projects.push(current);
    } else if (current) {
      current.description = `${current.description} ${line}`.trim();
    }
    if (projects.length >= 5) break;
  }

  for (const project of projects) {
    project.description = project.description
      ?.replace(/\s+/g, " ")
      .replace(/\s*(https?:\/\/\S+)\s*/g, " ")
      .trim();
    project.stack = SKILL_LIBRARY.filter((skill) =>
      new RegExp(`(^|[^a-z0-9+#.])${skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9+#.]|$)`, "i").test(
        `${project.name} ${project.description ?? ""}`,
      ),
    ).slice(0, 8);
  }

  return projects;
}

export function heuristicProfile(text: string): Partial<ProfileData> {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const email = text.match(EMAIL_REGEX)?.[0] ?? "";
  const urls = Array.from(new Set(text.match(URL_REGEX) ?? []));
  const links: Record<string, string> = {};
  for (const url of urls) {
    if (!links.linkedin && /linkedin\.com/i.test(url)) links.linkedin = url;
    else if (!links.github && /github\.com/i.test(url)) links.github = url;
    else if (!links.portfolio && !/mailto:|leetcode/i.test(url)) links.portfolio = url;
  }

  const nameLine = lines.find(
    (line) =>
      line.length <= 45 &&
      /^[A-Za-z][A-Za-z.' -]+$/.test(line) &&
      !/resume|curriculum|profile|engineer|developer|student/i.test(line),
  );
  const headlineLine = lines.find(
    (line) =>
      line !== nameLine &&
      line.length <= 110 &&
      !EMAIL_REGEX.test(line) &&
      !/https?:|linkedin|github/i.test(line) &&
      /engineer|developer|student|designer|analyst|intern|builder|founder/i.test(line),
  );

  const skills = SKILL_LIBRARY.filter((skill) =>
    new RegExp(
      `(^|[^a-z0-9+#.])${skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9+#.]|$)`,
      "i",
    ).test(text),
  );

  const education = section(text, ["education", "academics"]).filter((line) =>
    /university|college|institute|school|b\.?tech|b\.?e\.?|mba|bachelor|master/i.test(line),
  );
  if (!education.length) {
    education.push(
      ...lines.filter(
        (line) =>
          /b\.?tech|bachelor|university|college/i.test(line) &&
          line.length < 160 &&
          !/project|experience/i.test(line),
      ),
    );
  }
  const schools = Array.from(
    new Set(
      education
        .map((line) => line.split(/[·|,–—]/)[0]?.trim() ?? "")
        .filter((line) => line.length > 3 && line.length < 90),
    ),
  ).slice(0, 3);

  const experiences = parseExperiences(text);

  const interests: string[] = [];
  if (/ai|llm|rag|langgraph|machine learning|pytorch/i.test(text)) {
    interests.push("AI products", "developer tools");
  }
  if (/payment|fintech|bank|invest/i.test(text)) interests.push("fintech");
  if (/react|next\.js|ui|frontend/i.test(text)) interests.push("consumer internet");
  if (!interests.length) interests.push("AI products", "developer tools");

  const targetSectors = Array.from(
    new Set([
      ...(interests.includes("fintech") ? ["Fintech"] : []),
      "AI",
      "SaaS",
      "Consumer",
    ]),
  );

  const projects = parseProjects(text);

  return {
    name: nameLine ?? "",
    email,
    headline:
      headlineLine ??
      (skills.includes("React") || skills.includes("Next.js")
        ? "Full-stack engineer building AI products"
        : "Builder exploring AI products"),
    location: /(delhi|noida|gurugram|gurgaon|mumbai|bengaluru|bangalore|hyderabad|chennai|pune|kolkata)/i.test(
      text,
    )
      ? (text.match(
          /(delhi|noida|gurugram|gurgaon|mumbai|bengaluru|bangalore|hyderabad|chennai|pune|kolkata)/i,
        )?.[0] ?? "")
      : "",
    hometown: /delhi/i.test(text) ? "Delhi" : "",
    summary: "",
    links,
    education: Array.from(new Set(education)).slice(0, 4),
    experiences,
    projects,
    skills,
    interests,
    languages: /hindi/i.test(text) ? ["English", "Hindi"] : ["English"],
    schools,
    answers: {},
    targetRoles: ["Founding engineer", "AI engineer", "Product engineer"],
    targetSectors,
    targetCities: ["Delhi NCR", "Bengaluru", "Remote"],
    targetStages: ["Seed", "Series A", "Growth"],
  };
}

export function mergeProfile(
  base: Partial<ProfileData>,
  extracted: Partial<ProfileData> | null,
): Partial<ProfileData> {
  if (!extracted) return base;
  const result: Partial<ProfileData> = { ...base };
  for (const [key, value] of Object.entries(extracted)) {
    if (value === null || value === undefined || value === "") continue;
    if (Array.isArray(value) && value.length === 0) continue;
    if (
      typeof value === "object" &&
      !Array.isArray(value) &&
      Object.keys(value).length === 0
    )
      continue;
    (result as Record<string, unknown>)[key] = value;
  }
  return result;
}
