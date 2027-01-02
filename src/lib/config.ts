import path from "node:path";

// Only this Google account can add, edit, or delete games and publish store updates.
export const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "alqadyramz006@gmail.com").toLowerCase();

export const DISCORD_URL = "https://discord.gg/u8mPVXJzPY";
export const STORE_NAME = "NUQTA STORE";

export const SESSION_COOKIE = "nuqta_session";
export const OAUTH_STATE_COOKIE = "nuqta_oauth_state";
export const LANG_COOKIE = "nuqta_lang";

// All uploaded files (APKs, icons, screenshots, videos, store app builds).
export const STORAGE_DIR = path.resolve(process.env.STORAGE_DIR || path.join(process.cwd(), "storage"));

export const MAX_SCREENSHOTS = 10;
export const MIN_SCREENSHOTS = 1;

export const GAME_CATEGORIES = [
  "action",
  "adventure",
  "arcade",
  "casual",
  "puzzle",
  "strategy",
  "sports",
  "racing",
  "education",
  "social",
  "tools",
  "productivity",
] as const;

export type GameCategory = (typeof GAME_CATEGORIES)[number];

export function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("SESSION_SECRET must be set (at least 16 characters) in .env");
  }
  return secret;
}
