const fs = require("fs");
let url = (process.env.NUQTA_SERVER_URL || "").trim().replace(/\/+$/, "");
if (url && !/^[a-z]+:\/\//i.test(url)) url = "https://" + url;
let ok = false;
try {
  const u = new URL(url);
  ok = u.protocol === "https:" && u.hostname.includes(".") && u.hostname !== "your-domain.vercel.app";
} catch {}
if (!ok) {
  console.error("::error::NUQTA_SERVER_URL is missing or invalid. Add it in Settings > Secrets and variables > Actions, e.g. https://your-site.vercel.app");
  process.exit(1);
}
const file = "capacitor.config.json";
const config = JSON.parse(fs.readFileSync(file, "utf8"));
config.server.url = url;
fs.writeFileSync(file, JSON.stringify(config, null, 2) + "\n");
console.log("server.url =", url);
