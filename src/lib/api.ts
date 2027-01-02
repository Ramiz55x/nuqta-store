import "server-only";
import { NextResponse } from "next/server";
import { getSessionUser, type SessionUser } from "@/lib/session";

export function jsonError(status: number, message: string) {
  return NextResponse.json({ error: message }, { status });
}

export async function requireUser(): Promise<{ user: SessionUser } | { response: NextResponse }> {
  const user = await getSessionUser();
  if (!user) return { response: jsonError(401, "SIGN_IN_REQUIRED") };
  return { user };
}

export async function requireAdmin(): Promise<{ user: SessionUser } | { response: NextResponse }> {
  const user = await getSessionUser();
  if (!user) return { response: jsonError(401, "SIGN_IN_REQUIRED") };
  if (!user.isAdmin) return { response: jsonError(403, "ADMIN_ONLY") };
  return { user };
}
