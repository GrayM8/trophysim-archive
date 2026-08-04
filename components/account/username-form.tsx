"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AtSign, Check, Loader2 } from "lucide-react";
import { setUsername } from "@/lib/account-actions";
import { track } from "@/lib/analytics";
import { Input } from "@/components/ui/input";

export function UsernameForm({ current }: { current: string | null }) {
  const router = useRouter();
  const [editing, setEditing] = useState(current === null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const raw = String(new FormData(e.currentTarget).get("username") ?? "");
    const result = await setUsername(raw);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    track("username_set", { first_time: current === null });
    setEditing(false);
    router.refresh();
  }

  if (!editing && current) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href={`/u/${current}`}
          className="inline-flex items-center gap-1 text-sm font-medium text-gold underline-offset-4 hover:underline"
        >
          <AtSign className="size-3.5" />
          {current}
        </Link>
        <span className="text-xs text-muted-foreground">
          Your public profile: /u/{current}
        </span>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="text-xs uppercase tracking-[0.12em] text-muted-foreground hover:text-gold"
        >
          Change
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <div className="flex items-center gap-2">
        <span className="text-muted-foreground">@</span>
        <Input
          name="username"
          required
          minLength={3}
          maxLength={30}
          defaultValue={current ?? ""}
          placeholder="your-handle"
          className="h-9 w-56"
        />
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-gold bg-gold px-4 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold disabled:opacity-50"
        >
          {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
          {current ? "Update" : "Claim"}
        </button>
        {current && (
          <button
            type="button"
            onClick={() => {
              setEditing(false);
              setError(null);
            }}
            className="text-xs uppercase tracking-[0.12em] text-muted-foreground hover:text-foreground"
          >
            Cancel
          </button>
        )}
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
      <p className="text-xs text-muted-foreground">
        3–30 characters — lowercase letters, numbers, and hyphens; must be
        unique. Claiming a handle makes your published builds and reviews
        visible on a public profile page.
      </p>
    </form>
  );
}
