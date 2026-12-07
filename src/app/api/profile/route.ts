import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { recomputeMatches } from "@/lib/matches";
import { profileFromUser, profileToUserFields } from "@/lib/serialize";
import type { ProfileData } from "@/lib/types";

function stringArray(value: unknown, limit = 40) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, limit);
}

function sanitizeLinks(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, link]) => typeof link === "string")
    .map(([key, link]) => [key, (link as string).trim()])
    .filter(([, link]) => Boolean(link))
    .slice(0, 8);
  return Object.fromEntries(entries);
}

function sanitizeExperiences(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({
      company: typeof item.company === "string" ? item.company.trim().slice(0, 120) : "",
      role: typeof item.role === "string" ? item.role.trim().slice(0, 120) : "",
      period: typeof item.period === "string" ? item.period.trim().slice(0, 60) : "",
      location: typeof item.location === "string" ? item.location.trim().slice(0, 80) : "",
      bullets: stringArray(item.bullets, 8).map((bullet) => bullet.slice(0, 300)),
    }))
    .filter((item) => item.company || item.role)
    .slice(0, 8);
}

function sanitizeProjects(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({
      name: typeof item.name === "string" ? item.name.trim().slice(0, 120) : "",
      description:
        typeof item.description === "string" ? item.description.trim().slice(0, 400) : "",
      link: typeof item.link === "string" ? item.link.trim().slice(0, 300) : "",
      stack: stringArray(item.stack, 12),
    }))
    .filter((item) => item.name)
    .slice(0, 10);
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "No session" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<ProfileData>;
    const current = profileFromUser(user);
    if (!body.name?.trim()) {
      return NextResponse.json(
        { ok: false, error: "Your name is required." },
        { status: 400 },
      );
    }

    const next: ProfileData = {
      ...current,
      name: body.name?.trim().slice(0, 100) ?? current.name,
      email: body.email?.trim().slice(0, 160) ?? current.email,
      headline: body.headline?.trim().slice(0, 160) ?? current.headline,
      location: body.location?.trim().slice(0, 120) ?? current.location,
      hometown: body.hometown?.trim().slice(0, 80) ?? current.hometown,
      summary: body.summary?.trim().slice(0, 1200) ?? current.summary,
      links: sanitizeLinks(body.links ?? current.links),
      education: stringArray(body.education ?? current.education, 6),
      experiences: sanitizeExperiences(body.experiences ?? current.experiences),
      projects: sanitizeProjects(body.projects ?? current.projects),
      skills: stringArray(body.skills ?? current.skills),
      interests: stringArray(body.interests ?? current.interests),
      languages: stringArray(body.languages ?? current.languages, 10),
      schools: stringArray(body.schools ?? current.schools, 6),
      answers:
        body.answers && typeof body.answers === "object"
          ? Object.fromEntries(
              Object.entries(body.answers)
                .filter(([, value]) => typeof value === "string")
                .map(([key, value]) => [key, (value as string).slice(0, 600)]),
            )
          : current.answers,
      targetRoles: stringArray(body.targetRoles ?? current.targetRoles, 10),
      targetSectors: stringArray(body.targetSectors ?? current.targetSectors, 10),
      targetCities: stringArray(body.targetCities ?? current.targetCities, 10),
      targetStages: stringArray(body.targetStages ?? current.targetStages, 10),
    };

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: profileToUserFields(next),
    });
    const matchCount = await recomputeMatches(prisma, updated);

    revalidatePath("/dashboard");
    revalidatePath("/people");
    revalidatePath("/profile");

    return NextResponse.json({ ok: true, matches: matchCount });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: "Could not save your profile.",
        detail: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
