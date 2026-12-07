import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { prisma } from "./db";
import { DEMO_SESSION_KEY } from "./demo-profile";

export const SESSION_COOKIE = "cs_session";
const THIRTY_DAYS = 60 * 60 * 24 * 30;

export async function getSessionKey() {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value ?? null;
}

export async function getSessionUser() {
  const key = await getSessionKey();
  if (!key) return null;
  try {
    return await prisma.user.findUnique({ where: { sessionKey: key } });
  } catch {
    return null;
  }
}

export async function getDemoUser() {
  return prisma.user.findUnique({ where: { sessionKey: DEMO_SESSION_KEY } });
}

export function setSessionCookie(response: NextResponse, key: string) {
  response.cookies.set({
    name: SESSION_COOKIE,
    value: key,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THIRTY_DAYS,
  });
  return response;
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
