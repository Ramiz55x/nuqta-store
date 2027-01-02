import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { reviews } from "@/db/schema";
import { jsonError, requireUser } from "@/lib/api";

export const dynamic = "force-dynamic";

// The author can delete their own review; the admin can delete any review.
export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;

  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return jsonError(400, "INVALID_ID");

  const [review] = await db.select().from(reviews).where(eq(reviews.id, id)).limit(1);
  if (!review) return jsonError(404, "NOT_FOUND");
  if (review.userEmail !== auth.user.email && !auth.user.isAdmin) return jsonError(403, "FORBIDDEN");

  await db.delete(reviews).where(eq(reviews.id, id));
  return NextResponse.json({ ok: true });
}
