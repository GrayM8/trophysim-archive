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
    /**
     * Spec keys researched and confirmed NOT published by the manufacturer.
     *
     * This is deliberately separate from writing a sentinel into `specs`.
     * The rules engine treats an absent spec as meaningful — e.g. a cockpit
     * with no `torqueRatingNm` falls back to warning from `construction`
     * ("20 Nm on a wheel stand will flex") — so filling the gap with a
     * placeholder would SILENCE a real customer-facing warning. Recording
     * the unavailability here keeps the engine's view untouched while
     * letting the coverage panel stop nagging about a permanent state, and
     * stops the next person re-researching the same dead ends.
     */
    specsUnavailable: jsonb("specs_unavailable")
      .$type<string[]>()
      .notNull()
      .default([]),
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
/* Operations — leads, cron runs, affiliate pipeline                  */
/* ------------------------------------------------------------------ */

/**
 * Contact-form submissions. The form emails the founders, but email is a
 * lossy store: a Resend outage or a deleted thread loses the lead and there
 * is no way to measure conversion. Every submission lands here first; the
 * email send is best-effort on top.
 */
export const leads = pgTable(
  "leads",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    company: text("company"),
    companyAddress: text("company_address"),
    audience: text("audience"),
    budget: text("budget"),
    message: text("message").notNull(),
    /** `?source=` campaign tag (cota, configurator, guide-<slug>, …). */
    source: text("source"),
    /** Build slug attached via `?build=`, when the lead came from a build. */
    buildSlug: text("build_slug"),
    /** Deterministic parts-list code attached via `?list=`. */
    listCode: text("list_code"),
    /** Did the notification email actually send? */
    emailSent: boolean("email_sent").notNull().default(false),
    emailError: text("email_error"),
    /** Founder-managed pipeline: new → contacted → quoted → won / lost. */
    status: text("status").notNull().default("new"),
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("leads_created_at_idx").on(t.createdAt),
    index("leads_status_idx").on(t.status),
  ],
);

/**
 * One row per cron invocation. A nightly job that silently stops running
 * emits no error, so nothing alerts — the only way to notice is to record
 * that it ran and surface the last run.
 */
export const cronRuns = pgTable(
  "cron_runs",
  {
    id: text("id").primaryKey(),
    job: text("job").notNull(),
    startedAt: timestamp("started_at").notNull().defaultNow(),
    finishedAt: timestamp("finished_at"),
    /** running | ok | error */
    status: text("status").notNull().default("running"),
    durationMs: integer("duration_ms"),
    /** Per-stage results (feeds, snapshot, alerts) as returned by the job. */
    result: jsonb("result").$type<Record<string, unknown>>(),
    error: text("error"),
  },
  (t) => [index("cron_runs_job_started_idx").on(t.job, t.startedAt)],
);

/**
 * Affiliate program pipeline. One row per *program*, not per brand — a
 * network (Impact, ShareASale, AvantLink, CJ) or marketplace covers many
 * merchants at once, while a direct program covers one. `brandIds` links
 * back to the catalog so the queue can be ordered by revenue exposure
 * (products carried × typical price) rather than by guesswork.
 */
export const affiliatePrograms = pgTable(
  "affiliate_programs",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    /** direct | network | marketplace */
    kind: text("kind").notNull().default("direct"),
    /** Network hosting the program (Impact, ShareASale, …) when kind=network. */
    network: text("network"),
    /** Catalog brands this program would monetize. */
    brandIds: jsonb("brand_ids").$type<string[]>().notNull().default([]),

    /** not_started | researching | ready_to_apply | applied | pending | approved | live | rejected | no_program */
    status: text("status").notNull().default("not_started"),
    /** agent | human — who the next action is waiting on. */
    blockedOn: text("blocked_on").notNull().default("agent"),
    owner: text("owner"),
    nextAction: text("next_action"),
    dueAt: timestamp("due_at"),

    /* Research fields — an agent can fill every one of these. */
    signupUrl: text("signup_url"),
    programUrl: text("program_url"),
    contactEmail: text("contact_email"),
    contactName: text("contact_name"),
    commissionNote: text("commission_note"),
    cookieDays: integer("cookie_days"),
    payoutNote: text("payout_note"),
    restrictions: text("restrictions"),

    /* Integration — what turns an approved program into working offers. */
    /** Deep-link/tracking parameter format for offers.url. */
    linkFormat: text("link_format"),
    /** Publisher/affiliate id once approved. */
    publisherId: text("publisher_id"),
    hasProductFeed: boolean("has_product_feed"),
    feedUrl: text("feed_url"),
    feedNote: text("feed_note"),
    /** Set once an adapter exists in lib/configurator/price-feeds.ts. */
    adapterImplemented: boolean("adapter_implemented").notNull().default(false),

    appliedAt: timestamp("applied_at"),
    approvedAt: timestamp("approved_at"),
    notes: text("notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("affiliate_programs_status_idx").on(t.status),
    index("affiliate_programs_blocked_on_idx").on(t.blockedOn),
  ],
);

/* ------------------------------------------------------------------ */
/* Row types                                                          */
/* ------------------------------------------------------------------ */

export type Lead = typeof leads.$inferSelect;
export type CronRun = typeof cronRuns.$inferSelect;
export type AffiliateProgram = typeof affiliatePrograms.$inferSelect;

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
