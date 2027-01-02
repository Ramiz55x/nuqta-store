import "server-only";
import { and, desc, asc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { games, reviews } from "@/db/schema";
import { fileUrl } from "@/lib/format";

export const SORT_OPTIONS = ["popular", "least", "rating", "newest", "name"] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];

export const TYPE_OPTIONS = ["all", "game", "app"] as const;
export type TypeOption = (typeof TYPE_OPTIONS)[number];

const ratingAvgSql = sql<number>`coalesce((select avg(r.rating)::float from reviews r where r.game_id = ${games.id}), 0)`;
const ratingCountSql = sql<number>`coalesce((select count(*)::int from reviews r where r.game_id = ${games.id}), 0)`;

const gameColumns = {
  id: games.id,
  slug: games.slug,
  name: games.name,
  developer: games.developer,
  type: games.type,
  category: games.category,
  shortDescription: games.shortDescription,
  description: games.description,
  whatsNew: games.whatsNew,
  version: games.version,
  packageName: games.packageName,
  apkPath: games.apkPath,
  apkSize: games.apkSize,
  iconPath: games.iconPath,
  screenshots: games.screenshots,
  videoPath: games.videoPath,
  downloads: games.downloads,
  published: games.published,
  createdAt: games.createdAt,
  updatedAt: games.updatedAt,
  rating: ratingAvgSql,
  ratingCount: ratingCountSql,
};

export type GameRecord = {
  id: number;
  slug: string;
  name: string;
  developer: string;
  type: string;
  category: string;
  shortDescription: string;
  description: string;
  whatsNew: string;
  version: string;
  packageName: string;
  apkPath: string;
  apkSize: number;
  iconPath: string;
  screenshots: string[];
  videoPath: string | null;
  downloads: number;
  published: boolean;
  createdAt: Date;
  updatedAt: Date;
  rating: number;
  ratingCount: number;
};

export type GameCard = GameRecord & {
  iconUrl: string;
  screenshotUrls: string[];
  apkUrl: string;
  videoUrl: string | null;
};

export function toGameCard(g: GameRecord): GameCard {
  return {
    ...g,
    rating: Number(g.rating) || 0,
    ratingCount: Number(g.ratingCount) || 0,
    iconUrl: fileUrl(g.iconPath) as string,
    screenshotUrls: g.screenshots.map((s) => fileUrl(s) as string),
    apkUrl: fileUrl(g.apkPath, true) as string,
    videoUrl: fileUrl(g.videoPath),
  };
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export type ListOptions = {
  q?: string;
  type?: TypeOption;
  category?: string;
  sort?: SortOption;
  limit?: number;
  includeUnpublished?: boolean;
};

export async function listGames(opts: ListOptions = {}): Promise<GameCard[]> {
  const conditions: SQL[] = [];
  if (!opts.includeUnpublished) conditions.push(eq(games.published, true));
  if (opts.type && opts.type !== "all") conditions.push(eq(games.type, opts.type));
  if (opts.category) conditions.push(eq(games.category, opts.category));
  const q = opts.q?.trim();
  if (q) {
    const pattern = `%${escapeLike(q)}%`;
    const searchCond = or(ilike(games.name, pattern), ilike(games.developer, pattern), ilike(games.shortDescription, pattern));
    if (searchCond) conditions.push(searchCond);
  }

  let order: SQL[];
  switch (opts.sort) {
    case "least":
      order = [asc(games.downloads), asc(games.name)];
      break;
    case "rating":
      order = [desc(ratingAvgSql), desc(ratingCountSql), desc(games.downloads)];
      break;
    case "newest":
      order = [desc(games.createdAt)];
      break;
    case "name":
      order = [asc(games.name)];
      break;
    default:
      order = [desc(games.downloads), asc(games.name)];
  }

  const rows = await db
    .select(gameColumns)
    .from(games)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(...order)
    .limit(opts.limit ?? 200);

  return rows.map((r) => toGameCard(r as GameRecord));
}

export async function getGameBySlug(slug: string, includeUnpublished = false): Promise<GameCard | null> {
  const rows = await db
    .select(gameColumns)
    .from(games)
    .where(eq(games.slug, slug))
    .limit(1);
  const row = rows[0] as GameRecord | undefined;
  if (!row) return null;
  if (!row.published && !includeUnpublished) return null;
  return toGameCard(row);
}

export type ReviewRow = {
  id: number;
  userEmail: string;
  userName: string;
  userPicture: string;
  rating: number;
  comment: string;
  createdAt: Date;
  updatedAt: Date;
};

export async function listReviews(gameId: number): Promise<ReviewRow[]> {
  return db
    .select({
      id: reviews.id,
      userEmail: reviews.userEmail,
      userName: reviews.userName,
      userPicture: reviews.userPicture,
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
      updatedAt: reviews.updatedAt,
    })
    .from(reviews)
    .where(eq(reviews.gameId, gameId))
    .orderBy(desc(reviews.updatedAt))
    .limit(200);
}

/** Count of reviews per star value, index 0 = 1 star ... index 4 = 5 stars. */
export async function getRatingBreakdown(gameId: number): Promise<number[]> {
  const rows = await db
    .select({ rating: reviews.rating, count: sql<number>`count(*)::int` })
    .from(reviews)
    .where(eq(reviews.gameId, gameId))
    .groupBy(reviews.rating);
  const result = [0, 0, 0, 0, 0];
  for (const r of rows) {
    if (r.rating >= 1 && r.rating <= 5) result[r.rating - 1] = Number(r.count);
  }
  return result;
}
