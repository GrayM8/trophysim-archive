import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { smallButtonClasses } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function AdminGuidesPage() {
  const rows = await db
    .select()
    .from(schema.guides)
    .innerJoin(schema.builds, eq(schema.guides.buildId, schema.builds.id))
    .orderBy(asc(schema.guides.sortOrder), asc(schema.guides.createdAt));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-semibold tracking-tight">
          Build guides
        </h2>
        <Link href="/admin/guides/new" className={smallButtonClasses}>
          New guide
        </Link>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-sm border border-border/70 bg-card p-8 text-muted-foreground">
          No guides yet. Build the parts list in the builder, save it, then
          create a guide referencing the build slug.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-sm border border-border/70 bg-card">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-border/60 text-left">
                <th className="px-4 py-3 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  Title
                </th>
                <th className="px-4 py-3 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  Tier
                </th>
                <th className="px-4 py-3 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  Build
                </th>
                <th className="px-4 py-3 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  Order
                </th>
                <th className="px-4 py-3 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {rows.map(({ guides: guide, builds: build }) => (
                <tr key={guide.id} className="transition-colors hover:bg-gold/5">
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/guides/${guide.id}`}
                      className="font-medium hover:text-gold"
                    >
                      {guide.title}
                    </Link>
                    <span className="block text-xs text-muted-foreground">
                      /guides/{guide.slug}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {guide.tier ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/builds/${build.slug}`}
                      className="text-gold underline-offset-4 hover:underline"
                    >
                      {build.slug}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {guide.sortOrder}
                  </td>
                  <td className="px-4 py-3">
                    {guide.published ? (
                      <span className="rounded-sm border border-gold/50 bg-gold/10 px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-gold">
                        Published
                      </span>
                    ) : (
                      <span className="rounded-sm border border-border px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                        Draft
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
