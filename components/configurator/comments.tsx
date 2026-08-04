"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CornerDownRight, Loader2, MessageSquare, Trash2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { addComment, deleteComment } from "@/lib/configurator/actions";
import type { CommentWithUser } from "@/lib/configurator/queries";
import { track } from "@/lib/analytics";
import { Textarea } from "@/components/ui/textarea";
import { ReportButton } from "@/components/configurator/report-button";
import { Expand } from "@/components/motion/expand";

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
  const [replyingTo, setReplyingTo] = useState<string | null>(null);

  const isOwner = Boolean(session && buildOwnerId === session.user.id);

  const { topLevel, repliesByParent } = useMemo(() => {
    const topLevel = comments.filter((c) => c.parentId === null);
    const repliesByParent = new Map<string, CommentWithUser[]>();
    for (const comment of comments) {
      if (!comment.parentId) continue;
      const list = repliesByParent.get(comment.parentId) ?? [];
      list.push(comment);
      repliesByParent.set(comment.parentId, list);
    }
    return { topLevel, repliesByParent };
  }, [comments]);

  async function submitComment(body: string, parentId?: string) {
    setPending(true);
    setError(null);
    const result = await addComment({ slug: buildSlug, body, parentId });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return false;
    }
    track("comment_posted", {
      build_slug: buildSlug,
      is_reply: Boolean(parentId),
    });
    router.refresh();
    return true;
  }

  async function handleTopLevel(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = String(new FormData(e.currentTarget).get("body") ?? "");
    if (await submitComment(body)) formRef.current?.reset();
  }

  async function handleDelete(commentId: string) {
    const result = await deleteComment(commentId);
    if (result.ok) router.refresh();
  }

  // Author or build owner only — admin moderation lives in /admin/reports
  // (the server action still permits admins).
  function canDelete(comment: CommentWithUser): boolean {
    return Boolean(
      session && (comment.userId === session.user.id || isOwner),
    );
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

      {topLevel.length > 0 && (
        <ul className="mt-4 divide-y divide-border/40 rounded-sm border border-border/70 bg-card">
          {topLevel.map((comment) => {
            const replies = repliesByParent.get(comment.id) ?? [];
            return (
              <li key={comment.id} className="px-5 py-4">
                <CommentBody
                  comment={comment}
                  buildOwnerId={buildOwnerId}
                  canDelete={canDelete(comment)}
                  onDelete={() => handleDelete(comment.id)}
                />

                {/* Actions row */}
                {session && (
                  <button
                    type="button"
                    onClick={() =>
                      setReplyingTo(replyingTo === comment.id ? null : comment.id)
                    }
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-gold"
                  >
                    <CornerDownRight className="size-3.5" />
                    Reply
                  </button>
                )}

                {/* Replies */}
                {replies.length > 0 && (
                  <ul className="mt-3 space-y-3 border-l-2 border-border/60 pl-4">
                    {replies.map((reply) => (
                      <li key={reply.id}>
                        <CommentBody
                          comment={reply}
                          buildOwnerId={buildOwnerId}
                          canDelete={canDelete(reply)}
                          onDelete={() => handleDelete(reply.id)}
                        />
                      </li>
                    ))}
                  </ul>
                )}

                {/* Reply form */}
                <Expand show={replyingTo === comment.id}>
                  <ReplyForm
                    pending={pending}
                    error={error}
                    onCancel={() => {
                      setReplyingTo(null);
                      setError(null);
                    }}
                    onSubmit={async (body) => {
                      if (await submitComment(body, comment.id)) {
                        setReplyingTo(null);
                      }
                    }}
                  />
                </Expand>
              </li>
            );
          })}
        </ul>
      )}

      {session ? (
        <form
          ref={formRef}
          onSubmit={handleTopLevel}
          className="mt-4 space-y-3"
          noValidate
        >
          <Textarea
            name="body"
            rows={3}
            required
            maxLength={1000}
            placeholder="Ask about the build, suggest a swap, share your take…"
          />
          {error && replyingTo === null && (
            <p className="text-xs text-destructive">{error}</p>
          )}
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

function CommentBody({
  comment,
  buildOwnerId,
  canDelete,
  onDelete,
}: {
  comment: CommentWithUser;
  buildOwnerId: string | null;
  canDelete: boolean;
  onDelete: () => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <span className="text-sm font-medium">
            {comment.userUsername ? (
              <Link
                href={`/u/${comment.userUsername}`}
                className="underline-offset-4 hover:text-gold hover:underline"
              >
                {comment.userName ?? comment.userUsername}
              </Link>
            ) : (
              (comment.userName ?? "anonymous")
            )}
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
        <span className="flex items-center gap-1">
          <ReportButton targetType="comment" targetId={comment.id} />
          {canDelete && (
            <button
              type="button"
              onClick={onDelete}
              aria-label="Delete comment"
              className="rounded-sm p-1 text-muted-foreground transition-colors hover:text-destructive"
            >
              <Trash2 className="size-4" />
            </button>
          )}
        </span>
      </div>
      <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
        {comment.body}
      </p>
    </div>
  );
}

function ReplyForm({
  pending,
  error,
  onCancel,
  onSubmit,
}: {
  pending: boolean;
  error: string | null;
  onCancel: () => void;
  onSubmit: (body: string) => Promise<void>;
}) {
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const body = String(new FormData(e.currentTarget).get("body") ?? "");
        await onSubmit(body);
      }}
      className="mt-3 space-y-2 border-l-2 border-gold/40 pl-4"
      noValidate
    >
      <Textarea
        name="body"
        rows={2}
        required
        autoFocus
        maxLength={1000}
        placeholder="Write a reply…"
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-8 items-center gap-2 rounded-sm border border-gold bg-gold px-4 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold disabled:opacity-50"
        >
          {pending ? <Loader2 className="size-3 animate-spin" /> : null}
          Reply
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs uppercase tracking-[0.12em] text-muted-foreground hover:text-foreground"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
