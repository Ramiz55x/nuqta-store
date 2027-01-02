import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/config";
import { getPublicOrigin } from "@/lib/origin";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const response = NextResponse.redirect(`${getPublicOrigin(req)}/settings`, { status: 303 });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
