"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import { deleteBuild } from "@/lib/configurator/actions";

export function BuildActions({ slug }: { slug: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    if (!confirming) {
      setConfirming(true);
      setTimeout(() => setConfirming(false), 4000);
      return;
    }
    setPending(true);
    setError(null);
    const result = await deleteBuild(slug);
    setPending(false);
    setConfirming(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <span className="flex shrink-0 items-center gap-2">
      {error && <span className="text-xs text-destructive">{error}</span>}
      <Link
        href={`/builder?load=${slug}`}
        title="Open in builder"
        className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-border px-3 text-xs font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-gold"
      >
        <Pencil className="size-3.5" />
        Open
      </Link>
      <button
        type="button"
        onClick={handleDelete}
        disabled={pending}
        title="Delete build"
        className={`inline-flex h-8 items-center gap-1.5 rounded-sm border px-3 text-xs font-medium uppercase tracking-[0.12em] transition-colors disabled:opacity-50 ${
          confirming
            ? "border-destructive bg-destructive/10 text-destructive"
            : "border-border text-muted-foreground hover:border-destructive hover:text-destructive"
        }`}
      >
        {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
        {confirming ? "Sure?" : "Delete"}
      </button>
    </span>
  );
}
