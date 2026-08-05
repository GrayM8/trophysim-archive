import Link from "next/link";
import type { Verdict } from "@/lib/configurator/types";

/**
 * Verdict message with the suggested product's name rendered as a link to
 * its product page. Server- and client-safe (no hooks). Falls back to the
 * plain message when there's no suggestion or the name isn't in the text.
 */
export function VerdictMessage({ verdict }: { verdict: Verdict }) {
  const s = verdict.suggestion;
  const i = s ? verdict.message.indexOf(s.name) : -1;
  if (!s || i === -1) return <>{verdict.message}</>;
  return (
    <>
      {verdict.message.slice(0, i)}
      <Link
        href={`/parts/${s.categoryId}/${s.slug}`}
        className="font-medium text-gold underline underline-offset-4 hover:text-gold-soft"
      >
        {s.name}
      </Link>
      {verdict.message.slice(i + s.name.length)}
    </>
  );
}
