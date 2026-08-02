"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowBigUp, Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import {
  getBuildVoteState,
  toggleBuildVote,
} from "@/lib/configurator/actions";
import { track } from "@/lib/analytics";

/** Upvote control for published builds. Fetches live state on mount. */
export function VoteButton({ buildSlug }: { buildSlug: string }) {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [state, setState] = useState<{ count: number; voted: boolean } | null>(
    null,
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    getBuildVoteState(buildSlug).then((s) => {
      if (alive) setState(s);
    });
    return () => {
      alive = false;
    };
  }, [buildSlug]);

  async function handleToggle() {
    if (!session) {
      router.push(`/login?next=${encodeURIComponent(`/builds/${buildSlug}`)}`);
      return;
    }
    setPending(true);
    setError(null);
    const result = await toggleBuildVote(buildSlug);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (result.voted) track("build_voted", { build_slug: buildSlug });
    setState({ count: result.count, voted: result.voted });
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={handleToggle}
        disabled={pending || state === null}
        aria-pressed={state?.voted ?? false}
        className={`inline-flex h-9 items-center gap-1.5 rounded-sm border px-3 text-sm font-medium transition-colors disabled:opacity-50 ${
          state?.voted
            ? "border-gold bg-gold/10 text-gold"
            : "border-border text-foreground/80 hover:border-gold hover:text-gold"
        }`}
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <ArrowBigUp
            className={`size-4 ${state?.voted ? "fill-gold" : ""}`}
          />
        )}
        {state?.count ?? "–"}
      </button>
      {error && <span className="text-xs text-destructive">{error}</span>}
    </span>
  );
}
