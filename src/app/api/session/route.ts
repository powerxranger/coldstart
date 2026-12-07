import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionKey } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { setSessionCookie } from "@/lib/auth";

export async function POST() {
  try {
    const existingKey = await getSessionKey();
    if (existingKey) {
      const existing = await prisma.user.findUnique({
        where: { sessionKey: existingKey },
      });
      if (existing) return NextResponse.json({ ok: true, created: false });
    }

    const user = await prisma.user.create({
      data: {
        sessionKey: `user_${randomUUID()}`,
      },
    });
    const response = NextResponse.json({ ok: true, created: true });
    return setSessionCookie(response, user.sessionKey);
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Could not create a workspace. Make sure the database schema and seed are set up (npm run setup).",
        detail: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
