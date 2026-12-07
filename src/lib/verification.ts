import { resolveMx } from "node:dns/promises";

export type CandidateSeed = {
  address: string;
  pattern: string;
  confidence: number;
};

function cleanDomain(domain: string) {
  return domain
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0]
    .trim();
}

export function generateCandidates(name: string, domain: string): CandidateSeed[] {
  const clean = cleanDomain(domain);
  const parts = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);
  const first = parts[0];
  const last = parts.length > 1 ? parts[parts.length - 1] : "";
  if (!first || !clean) return [];

  const patterns = [
    { local: first, pattern: "first@", confidence: 0.56 },
    { local: last ? `${first}.${last}` : first, pattern: "first.last@", confidence: 0.5 },
    { local: last ? `${first}${last}` : first, pattern: "firstlast@", confidence: 0.42 },
    { local: last ? `${first[0]}${last}` : first, pattern: "flast@", confidence: 0.36 },
    { local: last ? `${first}_${last}` : first, pattern: "first_last@", confidence: 0.3 },
  ];

  const seen = new Set<string>();
  return patterns
    .map((item) => ({
      address: `${item.local}@${clean}`,
      pattern: item.pattern,
      confidence: item.confidence,
    }))
    .filter((item) => {
      if (seen.has(item.address)) return false;
      seen.add(item.address);
      return /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(item.address);
    });
}

export async function checkMx(domain: string) {
  const clean = cleanDomain(domain);
  try {
    const records = await Promise.race([
      resolveMx(clean),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("DNS timeout")), 5000),
      ),
    ]);
    return {
      domain: clean,
      hasMx: Array.isArray(records) && records.length > 0,
      provider: Array.isArray(records) && records[0] ? records[0].exchange : null,
      error: null as string | null,
    };
  } catch (error) {
    return {
      domain: clean,
      hasMx: false,
      provider: null,
      error: error instanceof Error ? error.message : "DNS lookup failed",
    };
  }
}

export type ProviderResult = {
  result: "deliverable" | "undeliverable" | "risky" | "unknown";
  raw: string;
  quality?: number;
};

export async function verifyWithMillionVerifier(
  email: string,
  apiKey: string,
): Promise<ProviderResult | null> {
  if (!apiKey) return null;
  try {
    const response = await fetch(
      `https://api.millionverifier.com/api/v3/?api=${encodeURIComponent(apiKey)}&email=${encodeURIComponent(email)}&timeout=10`,
      { signal: AbortSignal.timeout(15000) },
    );
    if (!response.ok) return null;
    const data = (await response.json()) as {
      result?: string;
      quality?: number;
      error?: string;
    };
    const result = data.result?.toLowerCase();
    return {
      result:
        result === "deliverable"
          ? "deliverable"
          : result === "undeliverable"
            ? "undeliverable"
            : result === "risky"
              ? "risky"
              : "unknown",
      raw: JSON.stringify(data),
      quality: data.quality,
    };
  } catch {
    return null;
  }
}

export function statusFor(
  base: string,
  mxValid: boolean,
  provider?: ProviderResult | null,
) {
  if (provider) {
    if (provider.result === "deliverable") return "verified";
    if (provider.result === "undeliverable") return "invalid";
    if (provider.result === "risky") return "risky";
  }
  if (!mxValid) return "invalid";
  if (base === "guessed") return "mx_valid";
  return base;
}

export function confidenceFor(base: number, mxValid: boolean, status: string) {
  if (status === "invalid") return 0.02;
  if (status === "verified") return 0.95;
  if (status === "risky") return Math.min(0.6, base + 0.1);
  if (mxValid) return Math.min(0.86, base + 0.22);
  return base;
}
