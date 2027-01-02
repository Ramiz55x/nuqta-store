import { NextResponse, type NextRequest } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { downloadEvents, games } from "@/db/schema";
import { jsonError } from "@/lib/api";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

// Called once when a user starts a new download. Each start adds 1 to the game's count.
export async function POST(_req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const user = await getSessionUser();

  const result = await db.transaction(async (tx) => {
    const [game] = await tx
      .select({ id: games.id })
      .from(games)
      .where(eq(games.slug, slug))
      .limit(1);
    if (!game) return null;
    await tx.insert(downloadEvents).values({ gameId: game.id, userEmail: user?.email ?? null });
    const [updated] = await tx
      .update(games)
      .set({ downloads: sql`${games.downloads} + 1` })
      .where(eq(games.id, game.id))
      .returning({ downloads: games.downloads });
    return updated;
  });

  if (!result) return jsonError(404, "NOT_FOUND");
  return NextResponse.json({ downloads: result.downloads });
}
