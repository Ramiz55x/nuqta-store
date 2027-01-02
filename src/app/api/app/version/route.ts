import fs from "node:fs";
import { NextResponse, type NextRequest } from "next/server";
import { jsonError, requireAdmin } from "@/lib/api";
import { fileUrl } from "@/lib/format";
import { resolveStoragePath, saveFile } from "@/lib/storage";

export const dynamic = "force-dynamic";

const APK_PATH = "store/nuqta-store.apk";
const META_PATH = "store/version.json";

type StoreMeta = { versionCode: number; versionName: string; notes: string; updatedAt: string };

function readMeta(): StoreMeta | null {
  const full = resolveStoragePath(META_PATH);
  if (!full || !fs.existsSync(full)) return null;
  try {
    return JSON.parse(fs.readFileSync(full, "utf8")) as StoreMeta;
  } catch {
    return null;
  }
}

// The Android app compares its own version code with this to show "update available".
export async function GET() {
  const meta = readMeta();
  if (!meta) return NextResponse.json({ versionCode: 0, versionName: "", apkUrl: null, notes: "" });
  return NextResponse.json({
    versionCode: meta.versionCode,
    versionName: meta.versionName,
    notes: meta.notes,
    updatedAt: meta.updatedAt,
    apkUrl: fileUrl(APK_PATH, true),
  });
}

// Admin only: publish a new store app build (APK) with its version code.
export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if ("response" in admin) return admin.response;

  const form = await req.formData();
  const apk = form.get("apk");
  const versionCode = Number(form.get("versionCode"));
  const versionName = String(form.get("versionName") ?? "").trim() || `${versionCode}`;
  const notes = String(form.get("notes") ?? "").trim().slice(0, 1000);

  if (!(apk instanceof File) || apk.size === 0 || !apk.name.toLowerCase().endsWith(".apk")) {
    return jsonError(400, "APK_REQUIRED");
  }
  if (!Number.isInteger(versionCode) || versionCode < 1) return jsonError(400, "VERSION_CODE_INVALID");

  const existing = readMeta();
  if (existing && versionCode <= existing.versionCode) return jsonError(400, "VERSION_NOT_NEWER");

  await saveFile(apk, APK_PATH);
  const meta: StoreMeta = { versionCode, versionName, notes, updatedAt: new Date().toISOString() };
  const metaFull = resolveStoragePath(META_PATH);
  if (metaFull) await fs.promises.writeFile(metaFull, JSON.stringify(meta, null, 2));
  return NextResponse.json({ ok: true, ...meta });
}
