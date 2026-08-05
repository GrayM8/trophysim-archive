"use client";

import { useState } from "react";
import { Check, Flag, Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { reportContent } from "@/lib/configurator/actions";

/**
 * Small flag control for user-generated content. Signed-in only (hidden
 * otherwise); one report per user per target — repeat reports no-op.
 */
export function ReportButton({
  targetType,
  targetId,
}: {
  targetType: "build" | "comment" | "review";
  targetId: string;
}) {
  const { data: session } = authClient.useSession();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!session) return null;

  if (done) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <Check className="size-3.5 text-gold" />
        Reported
      </span>
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const reason = String(new FormData(e.currentTarget).get("reason") ?? "");
    const result = await reportContent({
      targetType,
      targetId,
      reason: reason || undefined,
    });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setDone(true);
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Report this content"
        title="Report"
        className="rounded-sm p-1 text-muted-foreground/60 transition-colors hover:text-destructive"
      >
        <Flag className="size-3.5" />
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="inline-flex items-center gap-2">
      <input
        name="reason"
        maxLength={500}
        placeholder="Why? (optional)"
        autoFocus
        className="h-7 w-40 rounded-sm border border-input bg-background px-2 text-xs outline-none focus-visible:border-ring"
      />
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-7 items-center gap-1 rounded-sm border border-destructive/40 px-2 text-[10px] font-medium uppercase tracking-[0.12em] text-destructive transition-colors hover:border-destructive disabled:opacity-50"
      >
        {pending ? <Loader2 className="size-3 animate-spin" /> : <Flag className="size-3" />}
        Report
      </button>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground hover:text-foreground"
      >
        Cancel
      </button>
      {error && <span className="text-xs text-destructive">{error}</span>}
    </form>
  );
}
