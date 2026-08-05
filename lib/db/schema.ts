import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  primaryKey,
  timestamp,
  uniqueIndex,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import type { BuildItem, Platform, SpecField, SpecValues } from "@/lib/configurator/types";

/* ------------------------------------------------------------------ */
/* Catalog                                                            */
/* ------------------------------------------------------------------ */

export const categories = pgTable("categories", {
  /** Slug primary key, e.g. "wheelbase". */
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  singular: text("singular").notNull(),
  description: text("description"),
  sortOrder: integer("sort_order").notNull().default(0),
  /** Whether the builder treats this slot as part of a "complete" build. */
  required: boolean("required").notNull().default(false),
  /** Whether a build may contain multiple items from this category. */
  multi: boolean("multi").notNull().default(false),
  /** Category tile image (mega-menu, tiles). Icon placeholder when null. */
  imageUrl: text("image_url"),
  /** Drives the admin spec form and product filters for this category. */
  specFields: jsonb("spec_fields").$type<SpecField[]>().notNull().default([]),
});

export const brands = pgTable("brands", {
  /** Slug primary key, e.g. "moza". */
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  websiteUrl: text("website_url"),
});

export const products = pgTable(
  "products",
  {
    id: text("id").primaryKey(),
    /**
     * Compact serial id used ONLY by the deterministic parts-list URL codec
     * (lib/configurator/list-code.ts) — never rendered or referenced
     * elsewhere. Stable for the product's lifetime.
     */
    numId: serial("num_id"),
    slug: text("slug").notNull(),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id),
    brandId: text("brand_id")
      .notNull()
      .references(() => brands.id),
    name: text("name").notNull(),
    status: text("status", { enum: ["draft", "active", "discontinued"] })
      .notNull()
      .default("draft"),
    msrpCents: integer("msrp_cents"),
    imageUrl: text("image_url"),
    description: text("description"),
    /**
     * Baseline platform support. Conditional support (e.g. PlayStation only
     * with a licensed wheel on the base) is resolved by the rules engine
     * using specs on top of this list.
     */
    platforms: jsonb("platforms").$type<Platform[]>().notNull().default(["pc"]),
    specs: jsonb("specs").$type<SpecValues>().notNull().default({}),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("products_slug_idx").on(t.slug),
    uniqueIndex("products_num_id_idx").on(t.numId),
    index("products_category_idx").on(t.categoryId),
    index("products_brand_idx").on(t.brandId),
  ],
);

export const offers = pgTable(
  "offers",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    vendor: text("vendor").notNull(),
    /** Outbound link — affiliate-tagged once the program for that vendor exists. */
    url: text("url").notNull(),
    priceCents: integer("price_cents").notNull(),
    inStock: boolean("in_stock").notNull().default(true),
    lastCheckedAt: timestamp("last_checked_at").notNull().defaultNow(),
  },
  (t) => [index("offers_product_idx").on(t.productId)],
);

/* ------------------------------------------------------------------ */
/* Build comments (published builds only)                             */
/* ------------------------------------------------------------------ */

export const comments = pgTable(
  "comments",
  {
    id: text("id").primaryKey(),
    buildId: text("build_id")
      .notNull()
      .references(() => builds.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /**
     * Single-level threading: set only on replies, and always points at a
     * TOP-LEVEL comment (enforced in the action). Deleting the parent
     * cascades to its replies.
     */
    parentId: text("parent_id").references((): AnyPgColumn => comments.id, {
      onDelete: "cascade",
    }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("comments_build_idx").on(t.buildId)],
);

/* ------------------------------------------------------------------ */
/* Build photos (Vercel Blob URLs, owner-uploaded, max 6 per build)   */
/* ------------------------------------------------------------------ */

export const buildPhotos = pgTable(
  "build_photos",
  {
    id: text("id").primaryKey(),
    buildId: text("build_id")
      .notNull()
      .references(() => builds.id, { onDelete: "cascade" }),
    /** Public Vercel Blob URL (pathname prefix builds/<buildId>/). */
    url: text("url").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("build_photos_build_idx").on(t.buildId)],
);

/* ------------------------------------------------------------------ */
/* Build votes (one per user per published build)                     */
/* ------------------------------------------------------------------ */

export const buildVotes = pgTable(
  "build_votes",
  {
    buildId: text("build_id")
      .notNull()
      .references(() => builds.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.buildId, t.userId] }),
    index("build_votes_build_idx").on(t.buildId),
  ],
);

/* ------------------------------------------------------------------ */
/* Content reports (user flagging → founders get an email)            */
/* ------------------------------------------------------------------ */

export const reports = pgTable(
  "reports",
  {
    id: text("id").primaryKey(),
    targetType: text("target_type", {
      enum: ["build", "comment", "review"],
    }).notNull(),
    targetId: text("target_id").notNull(),
    reason: text("reason"),
    reporterId: text("reporter_id").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    // One report per user per target.
    uniqueIndex("reports_target_reporter_idx").on(
      t.targetType,
      t.targetId,
      t.reporterId,
    ),
  ],
);

/* ------------------------------------------------------------------ */
/* Part reviews                                                       */
/* ------------------------------------------------------------------ */

export const reviews = pgTable(
  "reviews",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** 1–5 stars. */
    rating: integer("rating").notNull(),
    body: text("body").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    // One review per user per product — writing again updates it.
    uniqueIndex("reviews_product_user_idx").on(t.productId, t.userId),
    index("reviews_product_idx").on(t.productId),
  ],
);

/* ------------------------------------------------------------------ */
/* Price history + alerts                                             */
/* ------------------------------------------------------------------ */

export const pricePoints = pgTable(
  "price_points",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    /** Matches offers.vendor, or the literal "MSRP" for manufacturer list price. */
    vendor: text("vendor").notNull(),
    priceCents: integer("price_cents").notNull(),
    inStock: boolean("in_stock").notNull().default(true),
    capturedAt: timestamp("captured_at").notNull().defaultNow(),
  },
  (t) => [index("price_points_product_time_idx").on(t.productId, t.capturedAt)],
);

export const priceAlerts = pgTable(
  "price_alerts",
  {
    id: text("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    thresholdCents: integer("threshold_cents").notNull(),
    /** Unsubscribe token (in every alert email). */
    token: text("token").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    /** Set when the alert fires; the alert is then inactive. */
    triggeredAt: timestamp("triggered_at"),
  },
  (t) => [
    index("price_alerts_product_idx").on(t.productId),
    uniqueIndex("price_alerts_token_idx").on(t.token),
  ],
);

/* ------------------------------------------------------------------ */
/* Builds (anonymous, shareable permalinks)                           */
/* ------------------------------------------------------------------ */

export const builds = pgTable(
  "builds",
  {
    id: text("id").primaryKey(),
    /** Short public slug for /builds/[slug]. */
    slug: text("slug").notNull(),
    name: text("name"),
    items: jsonb("items").$type<BuildItem[]>().notNull(),
    /** Attribution, e.g. "configurator" or a campaign source. */
    source: text("source"),
    /** Set when the build was saved by a signed-in user (anonymous = null). */
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    /** Owner-written blurb, shown when the build is published. */
    description: text("description"),
    /** Set when the owner publishes to the public Completed Builds gallery. */
    publishedAt: timestamp("published_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("builds_slug_idx").on(t.slug),
    index("builds_user_idx").on(t.userId),
    index("builds_published_idx").on(t.publishedAt),
  ],
);

/**
 * Admin-curated build guides (PCPP-style), each backed by a saved build and
 * loosely tied to a TrophySim service tier for cross-linking.
 */
export const guides = pgTable(
  "guides",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    /** Display tier label, e.g. "Trophy Premium" (matches lib/tiers.ts names). */
    tier: text("tier"),
    blurb: text("blurb").notNull(),
    buildId: text("build_id")
      .notNull()
      .references(() => builds.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull().default(0),
    published: boolean("published").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("guides_slug_idx").on(t.slug)],
);

/* ------------------------------------------------------------------ */
/* better-auth (admin logins only in v1)                              */
/* ------------------------------------------------------------------ */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: text("role"),
  /**
   * Claimable public handle (lowercase kebab), set from the account page —
   * unlocks the /u/[username] profile. Managed by our own action, not
   * better-auth.
   */
  username: text("username").unique(),
  banned: boolean("banned").default(false),
  banReason: text("ban_reason"),
  banExpires: timestamp("ban_expires"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  impersonatedBy: text("impersonated_by"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/* ------------------------------------------------------------------ */
/* Row types                                                          */
/* ------------------------------------------------------------------ */

export type Category = typeof categories.$inferSelect;
export type Brand = typeof brands.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Offer = typeof offers.$inferSelect;
export type Build = typeof builds.$inferSelect;
export type Guide = typeof guides.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type Comment = typeof comments.$inferSelect;
export type BuildPhoto = typeof buildPhotos.$inferSelect;
export type PricePoint = typeof pricePoints.$inferSelect;
export type PriceAlert = typeof priceAlerts.$inferSelect;
