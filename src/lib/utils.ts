import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function parseJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function titleCase(value: string) {
  return value
    .split(/\s+/)
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : word))
    .join(" ");
}

export function formatDate(value: string | Date | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function relativeDate(value: string | Date | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  const diff = Date.now() - date.getTime();
  const days = Math.floor(diff / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  return formatDate(date);
}

export function scoreLabel(score: number) {
  if (score >= 86) return "Exceptional";
  if (score >= 76) return "Strong";
  if (score >= 66) return "Promising";
  return "Exploratory";
}

export function scoreTone(score: number) {
  if (score >= 86) return "forest";
  if (score >= 76) return "saffron";
  return "sand";
}

export function confidenceLabel(status: string) {
  switch (status) {
    case "verified":
      return "Provider verified";
    case "mx_valid":
      return "Domain accepts mail";
    case "risky":
      return "Catch-all domain";
    case "invalid":
      return "Invalid domain";
    default:
      return "Pattern guess";
  }
}

export function confidencePercent(confidence: number) {
  return `${Math.round(confidence * 100)}%`;
}

export function normalize(value: string | null | undefined) {
  return (value ?? "").toLowerCase().trim();
}

export function sharedValues(a: string[], b: string[]) {
  const setB = new Set(b.map((value) => normalize(value)));
  return Array.from(
    new Set(a.filter((value) => setB.has(normalize(value)))),
  );
}

export function firstName(name: string) {
  return name.split(/\s+/)[0] ?? name;
}

/** Lowercase the first character unless it starts an acronym (AI, API, LLM). */
export function lowerFirst(value: string) {
  if (!value) return value;
  if (/^[A-Z]{2,}/.test(value)) return value;
  return value.charAt(0).toLowerCase() + value.slice(1);
}

const STOPWORDS = new Set(
  "a an and are as at be been being built building by for from has have in into is it its of on or our that the their they this to was we were will with your you i my me we us".split(
    " ",
  ),
);

export function tokenize(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#. ]/g, " ")
    .split(/\s+/)
    .map((token) => token.replace(/^\.+|\.+$/g, ""))
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

export function cosineSimilarity(a: string, b: string) {
  const tokensA = tokenize(a);
  const tokensB = tokenize(b);
  if (!tokensA.length || !tokensB.length) return 0;
  const freqA = new Map<string, number>();
  const freqB = new Map<string, number>();
  for (const token of tokensA) freqA.set(token, (freqA.get(token) ?? 0) + 1);
  for (const token of tokensB) freqB.set(token, (freqB.get(token) ?? 0) + 1);
  let dot = 0;
  for (const [token, count] of freqA) dot += count * (freqB.get(token) ?? 0);
  const magA = Math.sqrt(Array.from(freqA.values()).reduce((sum, n) => sum + n * n, 0));
  const magB = Math.sqrt(Array.from(freqB.values()).reduce((sum, n) => sum + n * n, 0));
  if (!magA || !magB) return 0;
  return dot / (magA * magB);
}

export function schoolKey(value: string) {
  const text = normalize(value);
  if (/\bdtu\b|delhi technological|delhi college of engineering/.test(text)) return "dtu";
  if (/iit delhi|indian institute of technology delhi/.test(text)) return "iit-delhi";
  if (/iit bombay/.test(text)) return "iit-bombay";
  if (/iit madras/.test(text)) return "iit-madras";
  if (/iit roorkee/.test(text)) return "iit-roorkee";
  if (/iit kanpur/.test(text)) return "iit-kanpur";
  if (/iit kharagpur/.test(text)) return "iit-kharagpur";
  if (/bits pilani/.test(text)) return "bits-pilani";
  if (/iiit hyderabad/.test(text)) return "iiit-hyderabad";
  if (/\biim\b|indian institute of management/.test(text)) return text.replace(/[^a-z]/g, "").slice(0, 30);
  return text.replace(/[^a-z0-9]/g, "").slice(0, 40);
}

export function cityKey(value: string | null | undefined) {
  const text = normalize(value);
  if (!text) return "";
  if (/delhi|noida|gurugram|gurgaon|ghaziabad|faridabad/.test(text)) return "delhi-ncr";
  if (/bengaluru|bangalore/.test(text)) return "bengaluru";
  if (/mumbai|bombay|thane|navi mumbai/.test(text)) return "mumbai";
  if (/chennai|madras/.test(text)) return "chennai";
  if (/hyderabad|secunderabad/.test(text)) return "hyderabad";
  if (/kolkata|calcutta/.test(text)) return "kolkata";
  if (/pune/.test(text)) return "pune";
  return text;
}

export function truncate(value: string, length: number) {
  if (value.length <= length) return value;
  return `${value.slice(0, length).replace(/\s+\S*$/, "")}…`;
}

export function outreachStatusLabel(status: string) {
  switch (status) {
    case "test_sent":
      return "Test sent";
    case "sent_manually":
      return "Sent manually";
    case "replied":
      return "Replied";
    case "no_reply":
      return "No reply";
    case "archived":
      return "Archived";
    default:
      return "Draft";
  }
}

export function outreachStatusTone(
  status: string,
):
  | "default"
  | "saffron"
  | "forest"
  | "sage"
  | "clay"
  | "outline"
  | "sand" {
  switch (status) {
    case "test_sent":
      return "forest";
    case "sent_manually":
      return "saffron";
    case "replied":
      return "sage";
    case "no_reply":
      return "sand";
    case "archived":
      return "outline";
    default:
      return "default";
  }
}

export function maskEmail(value: string) {
  const [local, domain] = value.split("@");
  if (!local || !domain) return value || "not set";
  const visible = local.slice(0, 2);
  return `${visible}${"•".repeat(Math.max(2, Math.min(6, local.length - 2)))}@${domain}`;
}

export function absoluteUrl(path: string) {
  const base = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return `${base.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
}
