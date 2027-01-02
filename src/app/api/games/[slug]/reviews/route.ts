import { NextResponse, type NextRequest } from "next/server";
import { sql, eq } from "drizzle-orm";
import { db } from "@/db";
import { games, reviews } from "@/db/schema";
import { jsonError, requireUser } from "@/lib/api";
import { getGameBySlug, listReviews } from "@/lib/queries";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ slug: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { slug } = await ctx.params;
  const game = await getGameBySlug(slug);
  if (!game) return jsonError(404, "NOT_FOUND");
  return NextResponse.json({ reviews: await listReviews(game.id) });
}

// Signed-in users can rate a game once; posting again updates their review.
export async function POST(req: NextRequest, ctx: Ctx) {
  const auth = await requireUser();
  if ("response" in auth) return auth.response;

  const { slug } = await ctx.params;
  const game = await getGameBySlug(slug);
  if (!game) return jsonError(404, "NOT_FOUND");

  let body: { rating?: unknown; comment?: unknown };
  try {
    body = await req.json();
  } catch {
    return jsonError(400, "INVALID_BODY");
  }
  const rating = Number(body.rating);
  const comment = typeof body.comment === "string" ? body.comment.trim() : "";
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return jsonError(400, "RATING_INVALID");
  if (comment.length > 1000) return jsonError(400, "COMMENT_TOO_LONG");

  const { user } = auth;
  await db
    .insert(reviews)
    .values({
      gameId: game.id,
      userEmail: user.email,
      userName: user.name,
      userPicture: user.picture,
      rating,
      comment,
    })
    .onConflictDoUpdate({
      target: [reviews.gameId, reviews.userEmail],
      set: {
        rating,
        comment,
        userName: user.name,
        userPicture: user.picture,
        updatedAt: sql`now()`,
      },
    });

  await db.update(games).set({ updatedAt: games.updatedAt }).where(eq(games.id, game.id));
  return NextResponse.json({ ok: true });
}
