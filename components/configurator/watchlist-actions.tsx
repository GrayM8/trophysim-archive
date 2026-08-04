"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { removePriceAlert } from "@/lib/configurator/actions";

/** Row-level remove for the watchlist. Low-stakes (re-addable) — one click. */
export function RemoveWatchButton({ alertId }: { alertId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <span className="inline-flex items-center gap-2">
      {error && <span className="text-xs text-destructive">{error}</span>}
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const res = await removePriceAlert(alertId);
            if (!res.ok) {
              setError(res.error ?? "Something went wrong.");
              return;
            }
            router.refresh();
          })
        }
        aria-label="Remove price watch"
        className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-border px-2.5 text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:border-destructive/50 hover:text-destructive disabled:opacity-50"
      >
        <X className="size-3.5" />
        {pending ? "Removing…" : "Remove"}
      </button>
    </span>
  );
}
