import { GAME_CATEGORIES, MAX_SCREENSHOTS, MIN_SCREENSHOTS } from "@/lib/config";

export type GameFields = {
  name: string;
  developer: string;
  type: "game" | "app";
  category: string;
  shortDescription: string;
  description: string;
  whatsNew: string;
  version: string;
  packageName: string;
};

export type ParsedGameForm = {
  fields: Partial<GameFields>;
  apk: File | null;
  icon: File | null;
  video: File | null;
  screenshots: File[];
};

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

function text(form: FormData, key: string): string | undefined {
  const v = form.get(key);
  return typeof v === "string" ? v.trim() : undefined;
}

function file(form: FormData, key: string): File | null {
  const v = form.get(key);
  return v instanceof File && v.size > 0 ? v : null;
}

export function parseGameForm(form: FormData): ParsedGameForm {
  const fields: Partial<GameFields> = {};
  const name = text(form, "name");
  if (name !== undefined) fields.name = name;
  const developer = text(form, "developer");
  if (developer !== undefined) fields.developer = developer;
  const type = text(form, "type");
  if (type !== undefined) fields.type = type === "app" ? "app" : "game";
  const category = text(form, "category");
  if (category !== undefined) fields.category = category;
  const shortDescription = text(form, "shortDescription");
  if (shortDescription !== undefined) fields.shortDescription = shortDescription;
  const description = text(form, "description");
  if (description !== undefined) fields.description = description;
  const whatsNew = text(form, "whatsNew");
  if (whatsNew !== undefined) fields.whatsNew = whatsNew;
  const version = text(form, "version");
  if (version !== undefined) fields.version = version;
  const packageName = text(form, "packageName");
  if (packageName !== undefined) fields.packageName = packageName;

  return {
    fields,
    apk: file(form, "apk"),
    icon: file(form, "icon"),
    video: file(form, "video"),
    screenshots: form.getAll("screenshots").filter((v): v is File => v instanceof File && v.size > 0),
  };
}

/** Returns an error code string (translated by the UI) or null when valid. */
export function validateGameInput(
  parsed: ParsedGameForm,
  mode: "create" | "update",
): string | null {
  const f = parsed.fields;
  if (mode === "create") {
    if (!f.name) return "NAME_REQUIRED";
    if (!f.shortDescription) return "SHORT_DESCRIPTION_REQUIRED";
    if (!f.description) return "DESCRIPTION_REQUIRED";
    if (!parsed.apk) return "APK_REQUIRED";
    if (!parsed.icon) return "ICON_REQUIRED";
    if (parsed.screenshots.length < MIN_SCREENSHOTS) return "SCREENSHOTS_REQUIRED";
  }
  if (f.name !== undefined && !f.name) return "NAME_REQUIRED";
  if (f.name && f.name.length > 60) return "NAME_TOO_LONG";
  if (f.shortDescription !== undefined && f.shortDescription.length > 120) return "SHORT_DESCRIPTION_TOO_LONG";
  if (f.description !== undefined && f.description.length > 4000) return "DESCRIPTION_TOO_LONG";
  if (f.category !== undefined && !(GAME_CATEGORIES as readonly string[]).includes(f.category)) return "CATEGORY_INVALID";
  if (parsed.apk && !parsed.apk.name.toLowerCase().endsWith(".apk")) return "APK_INVALID";
  if (parsed.icon && !IMAGE_TYPES.includes(parsed.icon.type)) return "IMAGE_INVALID";
  if (parsed.screenshots.length > MAX_SCREENSHOTS) return "SCREENSHOTS_TOO_MANY";
  if (parsed.screenshots.some((s) => !IMAGE_TYPES.includes(s.type))) return "IMAGE_INVALID";
  if (parsed.video && !VIDEO_TYPES.includes(parsed.video.type)) return "VIDEO_INVALID";
  return null;
}

export function extensionFor(file: File, fallback: string): string {
  const ext = file.name.includes(".") ? file.name.slice(file.name.lastIndexOf(".")).toLowerCase() : "";
  return ext && ext.length <= 6 ? ext : fallback;
}
