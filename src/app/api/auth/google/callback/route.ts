import { NextResponse, type NextRequest } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { OAUTH_STATE_COOKIE, SESSION_COOKIE } from "@/lib/config";
import { getPublicOrigin } from "@/lib/origin";
import { SESSION_MAX_AGE, createSessionToken } from "@/lib/session";

export const dynamic = "force-dynamic";

type TokenResponse = { access_token?: string; error?: string; error_description?: string };
type UserInfo = { email?: string; email_verified?: boolean; name?: string; picture?: string };

export async function GET(req: NextRequest) {
  const origin = getPublicOrigin(req);
  const fail = (reason: string) => NextResponse.redirect(`${origin}/settings?auth=${reason}`);

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return fail("not_configured");

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const savedState = req.cookies.get(OAUTH_STATE_COOKIE)?.value;
  if (!code || !state || !savedState || state !== savedState) return fail("invalid_state");

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
      cache: "no-store",
    });
    const token = (await tokenRes.json()) as TokenResponse;
    if (!tokenRes.ok || !token.access_token) return fail("token_failed");

    const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${token.access_token}` },
      cache: "no-store",
    });
    const info = (await infoRes.json()) as UserInfo;
    if (!infoRes.ok || !info.email || !info.email_verified) return fail("unverified_account");

    const email = info.email.toLowerCase();
    const name = info.name ?? email;
    const picture = info.picture ?? "";

    await db
      .insert(users)
      .values({ email, name, picture })
      .onConflictDoUpdate({
        target: users.email,
        set: { name, picture, lastLoginAt: sql`now()` },
      });

    const response = NextResponse.redirect(`${origin}/settings?auth=ok`);
    response.cookies.set(SESSION_COOKIE, createSessionToken({ email, name, picture }), {
      httpOnly: true,
      sameSite: "lax",
      secure: origin.startsWith("https"),
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });
    response.cookies.delete(OAUTH_STATE_COOKIE);
    return response;
  } catch (error) {
    console.error("Google sign-in failed", error);
    return fail("failed");
  }
}
