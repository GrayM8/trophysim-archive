import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { DeleteGuideButton, GuideForm } from "@/components/admin/guide-form";

export const dynamic = "force-dynamic";

export default async function EditGuidePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const rows = await db
    .select()
    .from(schema.guides)
    .innerJoin(schema.builds, eq(schema.guides.buildId, schema.builds.id))
    .where(eq(schema.guides.id, id));
  const row = rows[0];
  if (!row) notFound();

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/admin/guides"
          className="text-xs uppercase tracking-[0.12em] text-muted-foreground hover:text-gold"
        >
          ← Guides
        </Link>
        <h2 className="mt-2 font-display text-xl font-semibold tracking-tight">
          Edit guide
        </h2>
      </div>
      <GuideForm guide={row.guides} buildSlug={row.builds.slug} />
      <div className="border-t border-border/60 pt-6">
        <DeleteGuideButton guideId={row.guides.id} />
      </div>
    </div>
  );
}
