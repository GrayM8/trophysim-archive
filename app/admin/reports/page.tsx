import Link from "next/link";
import { desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { dismissReport, removeReportedContent } from "@/app/admin/actions";
import { ModerationActions } from "@/components/admin/moderation-actions";

export const dynamic = "force-dynamic";

const typeBadgeClasses: Record<string, string> = {
  build: "border-gold/50 text-gold",
  comment: "border-border text-muted-foreground",
  review: "border-border text-muted-foreground",
};

function fmtDate(d: Date): string {
  return new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function excerpt(text: string, max = 120): string {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max)}…` : t;
}

type ResolvedTarget = {
  /** One-line preview of the reported content. */
  preview: string;
  /** Public page the target lives on, when it still exists. */
  href: string | null;
};

export default async function AdminReportsPage() {
  const rows = await db
    .select({
      report: schema.reports,
      reporterName: schema.user.name,
      reporterEmail: schema.user.email,
    })
    .from(schema.reports)
    .leftJoin(schema.user, eq(schema.reports.reporterId, schema.user.id))
    .orderBy(desc(schema.reports.createdAt));

  // Batch-resolve targets per type; missing rows = content already removed.
  const idsOf = (type: string) =>
    rows.filter((r) => r.report.targetType === type).map((r) => r.report.targetId);
  const buildIds = idsOf("build");
  const commentIds = idsOf("comment");
  const reviewIds = idsOf("review");

  const [buildRows, commentRows, reviewRows] = await Promise.all([
    buildIds.length > 0
      ? db
          .select({
            id: schema.builds.id,
            slug: schema.builds.slug,
            name: schema.builds.name,
            publishedAt: schema.builds.publishedAt,
          })
          .from(schema.builds)
          .where(inArray(schema.builds.id, buildIds))
      : Promise.resolve([]),
    commentIds.length > 0
      ? db
          .select({
            id: schema.comments.id,
            body: schema.comments.body,
            buildSlug: schema.builds.slug,
          })
          .from(schema.comments)
          .innerJoin(schema.builds, eq(schema.comments.buildId, schema.builds.id))
          .where(inArray(schema.comments.id, commentIds))
      : Promise.resolve([]),
    reviewIds.length > 0
      ? db
          .select({
            id: schema.reviews.id,
            body: schema.reviews.body,
            productName: schema.products.name,
            productSlug: schema.products.slug,
            categoryId: schema.products.categoryId,
          })
          .from(schema.reviews)
          .innerJoin(schema.products, eq(schema.reviews.productId, schema.products.id))
          .where(inArray(schema.reviews.id, reviewIds))
      : Promise.resolve([]),
  ]);

  const targets = new Map<string, ResolvedTarget>();
  for (const b of buildRows) {
    targets.set(`build:${b.id}`, {
      preview: `${b.name ?? "Untitled build"}${b.publishedAt ? "" : " (unpublished)"}`,
      href: `/builds/${b.slug}`,
    });
  }
  for (const c of commentRows) {
    targets.set(`comment:${c.id}`, {
      preview: `“${excerpt(c.body)}”`,
      href: `/builds/${c.buildSlug}`,
    });
  }
  for (const r of reviewRows) {
    targets.set(`review:${r.id}`, {
      preview: `${r.productName}: “${excerpt(r.body)}”`,
      href: `/parts/${r.categoryId}/${r.productSlug}`,
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-semibold tracking-tight">
          Content reports
        </h2>
        <p className="text-xs text-muted-foreground">
          {rows.length} open {rows.length === 1 ? "report" : "reports"}
        </p>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-sm border border-border/70 bg-card p-8 text-muted-foreground">
          No open reports. Flagged builds, comments, and reviews land here.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-sm border border-border/70 bg-card">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b border-border/60 text-left">
                <th className="label-spaced px-4 py-3 text-muted-foreground">
                  Type
                </th>
                <th className="label-spaced px-4 py-3 text-muted-foreground">
                  Content
                </th>
                <th className="label-spaced px-4 py-3 text-muted-foreground">
                  Reporter
                </th>
                <th className="label-spaced px-4 py-3 text-muted-foreground">
                  Reported
                </th>
                <th className="label-spaced px-4 py-3 text-right text-muted-foreground">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {rows.map(({ report, reporterName, reporterEmail }) => {
                const target = targets.get(
                  `${report.targetType}:${report.targetId}`,
                );
                return (
                  <tr
                    key={report.id}
                    className="transition-colors hover:bg-gold/5"
                  >
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-sm border px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] ${typeBadgeClasses[report.targetType] ?? typeBadgeClasses.comment}`}
                      >
                        {report.targetType}
                      </span>
                    </td>
                    <td className="max-w-md px-4 py-3">
                      {target ? (
                        <>
                          {target.href ? (
                            <Link
                              href={target.href}
                              target="_blank"
                              className="font-medium hover:text-gold"
                            >
                              {target.preview}
                            </Link>
                          ) : (
                            <span className="font-medium">{target.preview}</span>
                          )}
                        </>
                      ) : (
                        <span className="text-muted-foreground">
                          (content removed)
                        </span>
                      )}
                      {report.reason && (
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          Reason: {excerpt(report.reason)}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {reporterName ?? (
                        <span className="text-muted-foreground">
                          (deleted user)
                        </span>
                      )}
                      {reporterEmail && (
                        <span className="block text-xs text-muted-foreground">
                          {reporterEmail}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {fmtDate(report.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <ModerationActions
                        items={[
                          {
                            label: "Dismiss",
                            armedLabel: "Confirm dismiss",
                            action: dismissReport.bind(null, report.id),
                          },
                          ...(target
                            ? [
                                {
                                  label:
                                    report.targetType === "build"
                                      ? "Unpublish"
                                      : "Remove content",
                                  armedLabel:
                                    report.targetType === "build"
                                      ? "Confirm unpublish"
                                      : "Confirm remove",
                                  danger: true,
                                  action: removeReportedContent.bind(
                                    null,
                                    report.id,
                                  ),
                                },
                              ]
                            : []),
                        ]}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
