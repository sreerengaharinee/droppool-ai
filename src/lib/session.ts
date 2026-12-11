// Tiny cookie session for the demo: pick a student account, get a signed cookie. No passwords.
// The cookie is HMAC-signed so it can't be edited by hand; set SESSION_SECRET in production.
import { createHmac, timingSafeEqual } from "node:crypto";
import type { User } from "@prisma/client";
import { prisma } from "./db";

export const SESSION_COOKIE = "dp_session";
const MAX_AGE_SEC = 60 * 60 * 24 * 30;

const secret = () => process.env.SESSION_SECRET || "droppool-dev-secret-change-me";
const sign = (userId: string) => createHmac("sha256", secret()).update(userId).digest("base64url");

export function sessionCookie(userId: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${userId}.${sign(userId)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE_SEC}${secure}`;
}

export const clearedSessionCookie = (): string => `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;

function readCookie(req: Request, name: string): string | null {
  const header = req.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return null;
}

/** The signed-in student, or null. Never throws on a bad or tampered cookie. */
export async function currentUser(req: Request): Promise<User | null> {
  const raw = readCookie(req, SESSION_COOKIE);
  if (!raw) return null;
  const dot = raw.lastIndexOf(".");
  if (dot < 1) return null;
  const id = raw.slice(0, dot);
  const given = Buffer.from(raw.slice(dot + 1));
  const expected = Buffer.from(sign(id));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return prisma.user.findUnique({ where: { id } });
}
