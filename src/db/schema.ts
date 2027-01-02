import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  email: text("email").primaryKey(),
  name: text("name").notNull().default(""),
  picture: text("picture").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }).notNull().defaultNow(),
});

export const games = pgTable(
  "games",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    developer: text("developer").notNull().default("NUQTA Studio"),
    type: text("type").notNull().default("game"), // 'game' | 'app'
    category: text("category").notNull().default("casual"),
    shortDescription: text("short_description").notNull().default(""),
    description: text("description").notNull().default(""),
    whatsNew: text("whats_new").notNull().default(""),
    version: text("version").notNull().default("1.0.0"),
    packageName: text("package_name").notNull().default(""),
    apkPath: text("apk_path").notNull(),
    apkSize: bigint("apk_size", { mode: "number" }).notNull().default(0),
    iconPath: text("icon_path").notNull(),
    screenshots: jsonb("screenshots").$type<string[]>().notNull().default([]),
    videoPath: text("video_path"),
    downloads: integer("downloads").notNull().default(0),
    published: boolean("published").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("games_slug_uidx").on(t.slug),
    index("games_downloads_idx").on(t.downloads),
  ],
);

export const reviews = pgTable(
  "reviews",
  {
    id: serial("id").primaryKey(),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    userEmail: text("user_email").notNull(),
    userName: text("user_name").notNull().default(""),
    userPicture: text("user_picture").notNull().default(""),
    rating: integer("rating").notNull(),
    comment: text("comment").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("reviews_game_user_uidx").on(t.gameId, t.userEmail)],
);

export const downloadEvents = pgTable(
  "download_events",
  {
    id: serial("id").primaryKey(),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    userEmail: text("user_email"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("download_events_game_idx").on(t.gameId)],
);
