import fs from "node:fs";
import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { games } from "@/db/schema";
import { jsonError, requireAdmin } from "@/lib/api";
import { extensionFor, parseGameForm, validateGameInput } from "@/lib/game-input";
import { getGameBySlug } from "@/lib/queries";
import { deleteStorageDir, deleteStorageFile, resolveStoragePath, saveFile } from "@/lib/storage";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ slug: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { slug } = await ctx.params;
  const game = await getGameBySlug(slug);
  if (!game) return jsonError(404, "NOT_FOUND");
  return NextResponse.json({ game });
}

// Admin only: edit details and optionally replace any file.
export async function PATCH(req: NextRequest, ctx: Ctx) {
  const admin = await requireAdmin();
  if ("response" in admin) return admin.response;

  const { slug } = await ctx.params;
  const existing = await getGameBySlug(slug, true);
  if (!existing) return jsonError(404, "NOT_FOUND");

  const form = await req.formData();
  const parsed = parseGameForm(form);
  const error = validateGameInput(parsed, "update");
  if (error) return jsonError(400, error);

  const base = `games/${existing.slug}`;
  const updates: Record<string, unknown> = { ...parsed.fields, updatedAt: new Date() };

  const publishedRaw = form.get("published");
  if (typeof publishedRaw === "string") updates.published = publishedRaw === "1";
  if (form.get("removeVideo") === "1") {
    await deleteStorageFile(existing.videoPath);
    updates.videoPath = null;
  }

  try {
    if (parsed.apk) {
      updates.apkSize = await saveFile(parsed.apk, `${base}/app.apk`);
      updates.apkPath = `${base}/app.apk`;
    }
    if (parsed.icon) {
      const iconPath = `${base}/icon${extensionFor(parsed.icon, ".png")}`;
      if (iconPath !== existing.iconPath) await deleteStorageFile(existing.iconPath);
      await saveFile(parsed.icon, iconPath);
      updates.iconPath = iconPath;
    }
    if (parsed.screenshots.length > 0) {
      await deleteStorageDir(`${base}/screenshots`);
      const list: string[] = [];
      for (let i = 0; i < parsed.screenshots.length; i++) {
        const shot = parsed.screenshots[i];
        const p = `${base}/screenshots/${i + 1}${extensionFor(shot, ".jpg")}`;
        await saveFile(shot, p);
        list.push(p);
      }
      updates.screenshots = list;
    }
    if (parsed.video) {
      const videoPath = `${base}/video${extensionFor(parsed.video, ".mp4")}`;
      if (existing.videoPath && existing.videoPath !== videoPath) await deleteStorageFile(existing.videoPath);
      await saveFile(parsed.video, videoPath);
      updates.videoPath = videoPath;
    }

    await db.update(games).set(updates).where(eq(games.slug, existing.slug));
    return NextResponse.json({ slug: existing.slug });
  } catch (err) {
    console.error("Game update failed", err);
    return jsonError(500, "UPDATE_FAILED");
  }
}

// Admin only: delete a game and all of its stored files.
export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const admin = await requireAdmin();
  if ("response" in admin) return admin.response;

  const { slug } = await ctx.params;
  const existing = await getGameBySlug(slug, true);
  if (!existing) return jsonError(404, "NOT_FOUND");

  await db.delete(games).where(eq(games.slug, existing.slug));
  const dir = resolveStoragePath(`games/${existing.slug}`);
  if (dir && fs.existsSync(dir)) await deleteStorageDir(`games/${existing.slug}`);
  return NextResponse.json({ ok: true });
}
