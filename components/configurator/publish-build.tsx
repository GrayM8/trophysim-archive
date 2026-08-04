"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Globe, Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { publishBuild, unpublishBuild } from "@/lib/configurator/actions";
import { track } from "@/lib/analytics";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Expand } from "@/components/motion/expand";

/**
 * Owner controls on a build page: publish to / remove from the public
 * Completed Builds gallery. Admins can also unpublish (moderation). The
 * server actions re-verify ownership — this component only decides what to
 * show.
 */
export function PublishBuild({
  slug,
  ownerId,
  initialTitle,
  initialDescription,
  isPublished,
}: {
  slug: string;
  ownerId: string | null;
  initialTitle: string | null;
  initialDescription: string | null;
  isPublished: boolean;
}) {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isOwner = Boolean(session && ownerId && session.user.id === ownerId);
  const isAdmin = session?.user.role === "admin";
  if (!isOwner && !(isAdmin && isPublished)) return null;

  async function handleUnpublish() {
    setPending(true);
    setError(null);
    const result = await unpublishBuild(slug);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  async function handlePublish(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    const result = await publishBuild({
      slug,
      title: String(form.get("title") ?? ""),
      description: String(form.get("description") ?? "") || undefined,
    });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    track("build_published", { slug });
    setOpen(false);
    router.refresh();
  }

  if (isPublished) {
    return (
      <div className="mt-8 rounded-sm border border-gold/40 bg-gold/5 px-5 py-4">
        <p className="inline-flex items-center gap-2 text-sm text-foreground/90">
          <CheckCircle2 className="size-4 text-gold" />
          {isOwner
            ? "This build is live in Completed Builds."
            : "Published build (admin view)."}
        </p>
        <button
          type="button"
          onClick={handleUnpublish}
          disabled={pending}
          className="mt-3 inline-flex h-9 items-center gap-2 rounded-sm border border-border px-4 text-xs font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-destructive hover:text-destructive disabled:opacity-50"
        >
          {pending ? <Loader2 className="size-3.5 animate-spin" /> : null}
          Remove from gallery
        </button>
        {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
      </div>
    );
  }

  return (
    <div className="mt-8 rounded-sm border border-border/70 bg-card px-5 py-4">
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 text-sm font-medium text-gold transition-colors hover:text-gold-soft"
        >
          <Globe className="size-4" />
          Publish this build to the public gallery
        </button>
      )}
      <Expand show={open}>
        <form onSubmit={handlePublish} className="space-y-3" noValidate>
          <p className="text-sm font-medium">Publish to Completed Builds</p>
          <Input
            name="title"
            required
            maxLength={80}
            defaultValue={initialTitle ?? ""}
            placeholder="Give your build a title"
          />
          <Textarea
            name="description"
            rows={3}
            maxLength={1000}
            defaultValue={initialDescription ?? ""}
            placeholder="What you built it for, what you'd change… (optional)"
          />
          {error && <p className="text-xs text-destructive">{error}</p>}
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={pending}
              className="inline-flex h-10 items-center gap-2 rounded-sm border border-gold bg-gold px-5 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold disabled:opacity-50"
            >
              {pending ? "Publishing…" : "Publish"}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs uppercase tracking-[0.12em] text-muted-foreground hover:text-foreground"
            >
              Cancel
            </button>
          </div>
        </form>
      </Expand>
    </div>
  );
}
