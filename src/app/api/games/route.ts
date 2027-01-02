import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/db";
import { games } from "@/db/schema";
import { requireAdmin, jsonError } from "@/lib/api";
import { MAX_SCREENSHOTS } from "@/lib/config";
import { extensionFor, parseGameForm, validateGameInput } from "@/lib/game-input";
import { listGames, SORT_OPTIONS, TYPE_OPTIONS, type SortOption, type TypeOption } from "@/lib/queries";
import { makeSlug } from "@/lib/slug";
import { deleteStorageDir, saveFile } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const sort = (SORT_OPTIONS as readonly string[]).includes(sp.get("sort") ?? "")
    ? (sp.get("sort") as SortOption)
    : "popular";
  const type = (TYPE_OPTIONS as readonly string[]).includes(sp.get("type") ?? "")
    ? (sp.get("type") as TypeOption)
    : "all";
  const list = await listGames({
    q: sp.get("q") ?? undefined,
    type,
    category: sp.get("category") ?? undefined,
    sort,
  });
  return NextResponse.json({ games: list });
}

// Admin only: create a new game/app with all its files.
export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if ("response" in admin) return admin.response;

  const form = await req.formData();
  const parsed = parseGameForm(form);
  const error = validateGameInput(parsed, "create");
  if (error) return jsonError(400, error);
  if (parsed.screenshots.length > MAX_SCREENSHOTS) return jsonError(400, "SCREENSHOTS_TOO_MANY");

  const f = parsed.fields;
  const slug = makeSlug(f.name!);
  const base = `games/${slug}`;

  try {
    const apkSize = await saveFile(parsed.apk!, `${base}/app.apk`);
    const iconPath = `${base}/icon${extensionFor(parsed.icon!, ".png")}`;
    await saveFile(parsed.icon!, iconPath);

    const screenshots: string[] = [];
    for (let i = 0; i < parsed.screenshots.length; i++) {
      const shot = parsed.screenshots[i];
      const p = `${base}/screenshots/${i + 1}${extensionFor(shot, ".jpg")}`;
      await saveFile(shot, p);
      screenshots.push(p);
    }

    let videoPath: string | null = null;
    if (parsed.video) {
      videoPath = `${base}/video${extensionFor(parsed.video, ".mp4")}`;
      await saveFile(parsed.video, videoPath);
    }

    const [row] = await db
      .insert(games)
      .values({
        slug,
        name: f.name!,
        developer: f.developer || "NUQTA Studio",
        type: f.type ?? "game",
        category: f.category || "casual",
        shortDescription: f.shortDescription ?? "",
        description: f.description ?? "",
        whatsNew: f.whatsNew ?? "",
        version: f.version || "1.0.0",
        packageName: f.packageName ?? "",
        apkPath: `${base}/app.apk`,
        apkSize,
        iconPath,
        screenshots,
        videoPath,
        published: true,
      })
      .returning({ slug: games.slug });

    return NextResponse.json({ game: row }, { status: 201 });
  } catch (err) {
    console.error("Game upload failed", err);
    await deleteStorageDir(base);
    return jsonError(500, "UPLOAD_FAILED");
  }
}
