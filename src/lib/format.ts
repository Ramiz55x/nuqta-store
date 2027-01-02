export function formatBytes(bytes: number, locale = "en"): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, i);
  const digits = i === 0 ? 0 : value < 10 ? 1 : 0;
  const formatted = value.toLocaleString(locale === "ar" ? "ar-EG" : "en-US", {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  });
  return `${formatted} ${units[i]}`;
}

export function formatCount(n: number, locale = "en"): string {
  if (n < 1000) return n.toLocaleString(locale === "ar" ? "ar-EG" : "en-US");
  const units = [
    { v: 1e9, s: "B" },
    { v: 1e6, s: "M" },
    { v: 1e3, s: "K" },
  ];
  for (const u of units) {
    if (n >= u.v) {
      const val = n / u.v;
      return `${val >= 10 ? Math.floor(val) : val.toFixed(1).replace(/\.0$/, "")}${u.s}`;
    }
  }
  return String(n);
}

/** Converts a storage-relative path into a public API URL. */
export function fileUrl(relativePath: string | null | undefined, download = false): string | null {
  if (!relativePath) return null;
  return `/api/files?p=${encodeURIComponent(relativePath)}${download ? "&dl=1" : ""}`;
}
