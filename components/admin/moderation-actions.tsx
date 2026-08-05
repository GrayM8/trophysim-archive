"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { dangerButtonClasses, smallButtonClasses } from "./ui";

type ModerationItem = {
  label: string;
  /** Shown after the first click arms the action (two-step confirm). */
  armedLabel: string;
  danger?: boolean;
  /** Bound server action, e.g. dismissReport.bind(null, id). */
  action: () => Promise<{ ok: boolean; error?: string }>;
};

/**
 * Row actions for the admin moderation tables (Gallery, Reports). House
 * two-step confirm for destructive actions: first click arms, second click
 * runs; auto-disarms after 4s — same pattern as the catalog bulk bar.
 */
export function ModerationActions({ items }: { items: ModerationItem[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [armed, setArmed] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Auto-disarm if the admin walks away.
  useEffect(() => {
    if (armed === null) return;
    const t = setTimeout(() => setArmed(null), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  const run = (item: ModerationItem) => {
    if (armed !== item.label) {
      setArmed(item.label);
      setError(null);
      return;
    }
    setArmed(null);
    startTransition(async () => {
      const result = await item.action();
      if (!result.ok) {
        setError(result.error ?? "Something went wrong.");
        return;
      }
      router.refresh();
    });
  };

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {error && <span className="text-xs text-destructive">{error}</span>}
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          onClick={() => run(item)}
          disabled={pending}
          className={item.danger ? dangerButtonClasses : smallButtonClasses}
        >
          {armed === item.label ? item.armedLabel : item.label}
        </button>
      ))}
    </div>
  );
}
