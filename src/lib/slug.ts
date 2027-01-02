import { randomBytes } from "node:crypto";

/** Creates a URL-safe slug. Non-latin names fall back to a random id. */
export function makeSlug(name: string): string {
  const base = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
  const suffix = randomBytes(3).toString("hex");
  return base ? `${base}-${suffix}` : `game-${suffix}`;
}
