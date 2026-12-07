import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  checkMx,
  confidenceFor,
  generateCandidates,
  statusFor,
  verifyWithMillionVerifier,
} from "@/lib/verification";
import { toEmailCandidateView } from "@/lib/serialize";

export const maxDuration = 60;

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "No session" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      personId?: string;
      provider?: boolean;
    };
    if (!body.personId) {
      return NextResponse.json({ ok: false, error: "Person id required" }, { status: 400 });
    }

    const person = await prisma.person.findUnique({
      where: { id: body.personId },
      include: { startup: true, emailCandidates: true },
    });
    if (!person) {
      return NextResponse.json({ ok: false, error: "Person not found" }, { status: 404 });
    }

    if (!person.emailCandidates.length) {
      const candidates = generateCandidates(person.name, person.startup.domain);
      await prisma.emailCandidate.createMany({
        data: candidates.map((candidate) => ({
          personId: person.id,
          address: candidate.address,
          pattern: candidate.pattern,
          status: "guessed",
          confidence: candidate.confidence,
        })),
      });
    }

    const candidates = await prisma.emailCandidate.findMany({
      where: { personId: person.id },
      orderBy: { confidence: "desc" },
    });
    const mx = await checkMx(person.startup.domain);
    const apiKey = process.env.MILLIONVERIFIER_API_KEY?.trim() ?? "";
    const useProvider = Boolean(body.provider && apiKey);

    const updated = [];
    for (const candidate of candidates) {
      const provider =
        useProvider && candidate === candidates[0]
          ? await verifyWithMillionVerifier(candidate.address, apiKey)
          : null;
      const status = statusFor("guessed", mx.hasMx, provider);
      const confidence = confidenceFor(candidate.confidence, mx.hasMx, status);
      const row = await prisma.emailCandidate.update({
        where: { id: candidate.id },
        data: {
          status,
          confidence,
          provider: provider ? "millionverifier" : mx.provider,
          checkedAt: new Date(),
        },
      });
      updated.push(toEmailCandidateView(row));
    }

    return NextResponse.json({
      ok: true,
      mx: { domain: mx.domain, hasMx: mx.hasMx, provider: mx.provider, error: mx.error },
      candidates: updated,
      providerUsed: useProvider,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: "Could not verify this domain.",
        detail: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}

export const dynamic = "force-dynamic";
