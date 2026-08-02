"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, MessageSquare, Trash2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { addComment, deleteComment } from "@/lib/configurator/actions";
import type { CommentWithUser } from "@/lib/configurator/queries";
import { track } from "@/lib/analytics";
import { Textarea } from "@/components/ui/textarea";

export function BuildComments({
  buildSlug,
  buildOwnerId,
  buildPath,
  comments,
}: {
  buildSlug: string;
  buildOwnerId: string | null;
  /** e.g. /builds/x7k2m9 — for the sign-in redirect. */
  buildPath: string;
  comments: CommentWithUser[];
}) {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = session?.user.role === "admin";
  const isOwner = Boolean(session && buildOwnerId === session.user.id);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const body = String(new FormData(e.currentTarget).get("body") ?? "");
    const result = await addComment({ slug: buildSlug, body });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    track("comment_posted", { build_slug: buildSlug });
    formRef.current?.reset();
    router.refresh();
  }

  async function handleDelete(commentId: string) {
    const result = await deleteComment(commentId);
    if (result.ok) router.refresh();
  }

  return (
    <section className="mt-10">
      <h2 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight">
        <MessageSquare className="size-5 text-gold" />
        Comments
        <span className="text-sm font-normal text-muted-foreground">
          {comments.length}
        </span>
      </h2>

      {comments.length > 0 && (
        <ul className="mt-4 divide-y divide-border/40 rounded-sm border border-border/70 bg-card">
          {comments.map((comment) => {
            const canDelete =
              session &&
              (comment.userId === session.user.id || isOwner || isAdmin);
            return (
              <li key={comment.id} className="px-5 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-baseline gap-3">
                    <span className="text-sm font-medium">
                      {comment.userName ?? "anonymous"}
                      {comment.userId === buildOwnerId && (
                        <span className="ml-1.5 rounded-sm border border-gold/50 bg-gold/10 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.14em] text-gold">
                          Builder
                        </span>
                      )}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(comment.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDelete(comment.id)}
                      aria-label="Delete comment"
                      className="rounded-sm p-1 text-muted-foreground transition-colors hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                  {comment.body}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      {session ? (
        <form ref={formRef} onSubmit={handleSubmit} className="mt-4 space-y-3">
          <Textarea
            name="body"
            rows={3}
            required
            maxLength={1000}
            placeholder="Ask about the build, suggest a swap, share your take…"
          />
          {error && <p className="text-xs text-destructive">{error}</p>}
          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-10 items-center gap-2 rounded-sm border border-gold bg-gold px-5 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold disabled:opacity-50"
          >
            {pending ? <Loader2 className="size-3.5 animate-spin" /> : null}
            Post comment
          </button>
        </form>
      ) : (
        <p className="mt-4 rounded-sm border border-border/70 bg-card px-5 py-4 text-sm text-muted-foreground">
          <Link
            href={`/login?next=${encodeURIComponent(buildPath)}`}
            className="font-medium text-gold underline underline-offset-4"
          >
            Sign in
          </Link>{" "}
          to join the conversation.
        </p>
      )}
    </section>
  );
}
