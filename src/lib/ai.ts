import { createHash } from "node:crypto";
import { prisma } from "./db";
import type { PersonView, ProfileData } from "./types";

const FALLBACK_MODELS = [
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "recursive/flint-v1.1:free",
];

export function isAiConfigured() {
  return Boolean(process.env.OPENROUTER_API_KEY?.trim());
}

function models() {
  const preferred = process.env.OPENROUTER_MODEL?.trim();
  return Array.from(new Set([preferred, ...FALLBACK_MODELS].filter(Boolean) as string[]));
}

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

async function callOpenRouter(
  messages: ChatMessage[],
  options: { temperature?: number; maxTokens?: number } = {},
) {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) return null;

  for (const model of models()) {
    const started = Date.now();
    try {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer":
            process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
          "X-Title": "Coldstart",
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: options.temperature ?? 0.5,
          max_tokens: options.maxTokens ?? 400,
        }),
        signal: AbortSignal.timeout(25000),
      });
      if (!response.ok) {
        const error = await response.text();
        await logRun({
          kind: "chat",
          model,
          inputHash: hash(messages.map((message) => message.content).join("\n")),
          output: null,
          status: `http_${response.status}`,
          latencyMs: Date.now() - started,
          error: error.slice(0, 500),
        });
        continue;
      }
      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };
      const content = data.choices?.[0]?.message?.content?.trim();
      if (!content) continue;
      await logRun({
        kind: "chat",
        model,
        inputHash: hash(messages.map((message) => message.content).join("\n")),
        output: content.slice(0, 4000),
        status: "success",
        tokensIn: data.usage?.prompt_tokens ?? null,
        tokensOut: data.usage?.completion_tokens ?? null,
        latencyMs: Date.now() - started,
      });
      return { content, model };
    } catch (error) {
      await logRun({
        kind: "chat",
        model,
        inputHash: hash(messages.map((message) => message.content).join("\n")),
        output: null,
        status: "error",
        latencyMs: Date.now() - started,
        error: error instanceof Error ? error.message.slice(0, 500) : "Unknown error",
      });
    }
  }
  return null;
}

function hash(value: string) {
  return createHash("sha256").update(value).digest("hex").slice(0, 32);
}

async function logRun(data: {
  kind: string;
  model: string;
  inputHash: string;
  output: string | null;
  status: string;
  tokensIn?: number | null;
  tokensOut?: number | null;
  latencyMs: number;
  error?: string | null;
}) {
  try {
    await prisma.aiRun.create({
      data: {
        kind: data.kind,
        model: data.model,
        inputHash: data.inputHash,
        output: data.output,
        status: data.status,
        tokensIn: data.tokensIn ?? null,
        tokensOut: data.tokensOut ?? null,
        latencyMs: data.latencyMs,
        error: data.error ?? null,
      },
    });
  } catch {
    // Logging must never break the product.
  }
}

function validConnection(sentence: string, fallback: string) {
  const clean = sentence.replace(/^["'“”]+|["'“”]+$/g, "").trim();
  if (clean.length < 30 || clean.length > 240) return false;
  if (/\d/.test(clean)) return false;
  if (!/\b(i|we|my|our)\b/i.test(clean)) return false;
  if (/\b(met|worked together|loved your post|your tweet|your podcast|saw your post)\b/i.test(clean))
    return false;
  return clean !== fallback;
}

export async function generateConnectionSentence(input: {
  profile: ProfileData;
  person: PersonView;
  fallback: string;
  basis: string;
}) {
  if (!isAiConfigured()) {
    return { sentence: input.fallback, model: "template", status: "fallback" };
  }

  const facts = {
    candidate: {
      name: input.person.name,
      role: input.person.role,
      company: input.person.startup.name,
      company_focus: input.person.startup.subSector ?? input.person.startup.sector,
      education: input.person.education,
      interests: input.person.interests,
      hometown: input.person.hometown,
      prior_companies: input.person.priorCompanies,
    },
    sender: {
      name: input.profile.name,
      headline: input.profile.headline,
      education: input.profile.education,
      interests: input.profile.interests,
      hometown: input.profile.hometown,
      recent_work: input.profile.experiences[0]?.bullets?.[0] ?? input.profile.projects[0]?.description ?? "",
    },
    connection_basis: input.basis,
    draft_template_sentence: input.fallback,
  };

  const result = await callOpenRouter(
    [
      {
        role: "system",
        content:
          "You write exactly one connection sentence for a cold email from a student to an Indian startup founder. Use ONLY the facts in the user message. Never invent a meeting, a shared employer, a post, a metric, or a personal detail. First person. 18-34 words. No greeting, no sign-off, no quotation marks, no emoji, no exclamation mark, no numbers. Return only the sentence.",
      },
      {
        role: "user",
        content: JSON.stringify(facts),
      },
    ],
    { temperature: 0.55, maxTokens: 120 },
  );

  if (!result?.content || !validConnection(result.content, input.fallback)) {
    return { sentence: input.fallback, model: "template", status: "fallback" };
  }

  return {
    sentence: result.content.replace(/^["'“”]+|["'“”]+$/g, "").trim(),
    model: result.model,
    status: "ai",
  };
}

export async function extractProfileWithAi(text: string) {
  if (!isAiConfigured()) return null;
  const result = await callOpenRouter(
    [
      {
        role: "system",
        content:
          "You extract a structured candidate profile from a CV. Return strict JSON only, no markdown. Shape: {name, email, headline, location, summary, links:{portfolio,linkedin,github}, education:[strings], experiences:[{company,role,period,location,bullets:[strings]}], projects:[{name,description,link,stack:[strings]}], skills:[strings], interests:[strings], languages:[strings], schools:[strings]}. Use only facts present in the CV. Omit fields you cannot infer. Keep summary under 45 words.",
      },
      { role: "user", content: text.slice(0, 14000) },
    ],
    { temperature: 0.1, maxTokens: 1400 },
  );
  if (!result?.content) return null;
  const start = result.content.indexOf("{");
  const end = result.content.lastIndexOf("}");
  if (start === -1 || end === -1) return null;
  try {
    return JSON.parse(result.content.slice(start, end + 1)) as Partial<ProfileData>;
  } catch {
    return null;
  }
}
