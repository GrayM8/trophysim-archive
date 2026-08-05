import Link from "next/link";
import { GuideForm } from "@/components/admin/guide-form";

export const dynamic = "force-dynamic";

export default function NewGuidePage() {
  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/guides"
          className="text-xs uppercase tracking-[0.12em] text-muted-foreground hover:text-gold"
        >
          ← Guides
        </Link>
        <h2 className="mt-2 font-display text-xl font-semibold tracking-tight">
          New guide
        </h2>
      </div>
      <GuideForm />
    </div>
  );
}
