import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { ADMIN_EMAIL, SESSION_COOKIE, getSessionSecret } from "@/lib/config";

export type SessionUser = {
  email: string;
  name: string;
  picture: string;
  isAdmin: boolean;
};

type SessionPayload = SessionUser & { exp: number };

const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

function sign(data: string): string {
  return createHmac("sha256", getSessionSecret()).update(data).digest("base64url");
}

export function createSessionToken(user: Omit<SessionUser, "isAdmin">): string {
  const payload: SessionPayload = {
    email: user.email.toLowerCase(),
    name: user.name,
    picture: user.picture,
    isAdmin: user.email.toLowerCase() === ADMIN_EMAIL,
    exp: Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function readSessionToken(token: string | undefined | null): SessionUser | null {
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;

  const expected = Buffer.from(sign(body));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload;
    if (!payload.email || payload.exp * 1000 < Date.now()) return null;
    // Re-evaluate admin status against the current ADMIN_EMAIL on every request.
    return {
      email: payload.email,
      name: payload.name,
      picture: payload.picture,
      isAdmin: payload.email.toLowerCase() === ADMIN_EMAIL,
    };
  } catch {
    return null;
  }
}

export const SESSION_MAX_AGE = MAX_AGE_SECONDS;

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  return readSessionToken(store.get(SESSION_COOKIE)?.value);
}
