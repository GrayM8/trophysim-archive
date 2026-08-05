import { AlertTriangle, CheckCircle2, Info, OctagonX } from "lucide-react";
import type { Platform, Verdict } from "@/lib/configurator/types";
import { PLATFORM_LABELS } from "@/lib/configurator/types";
import { VerdictMessage } from "./verdict-message";

export function VerdictIcon({ level }: { level: Verdict["level"] }) {
  if (level === "incompatible") {
    return <OctagonX className="mt-0.5 size-4 shrink-0 text-destructive" />;
  }
  if (level === "warning") {
    return <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber" />;
  }
  return <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" />;
}

/**
 * The compatibility banner — identical wherever a parts list is judged
 * (builder, /list pages, build permalinks). Server-safe: no hooks.
 */
export function CompatPanel({
  verdicts,
  platforms,
  extra,
}: {
  verdicts: Verdict[];
  platforms: Platform[];
  extra?: React.ReactNode;
}) {
  const issueCount = verdicts.filter((v) => v.level === "incompatible").length;
  const warningCount = verdicts.filter((v) => v.level === "warning").length;
  return (
    <div
      className={`rounded-sm border px-4 py-3 text-sm ${
        issueCount > 0
          ? "border-destructive/40 bg-destructive/5"
          : warningCount > 0
            ? "border-amber/40 bg-amber/5"
            : "border-gold/40 bg-gold/5"
      }`}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="inline-flex items-center gap-2 font-medium">
          {issueCount > 0 ? (
            <>
              <OctagonX className="size-4 text-destructive" />
              {issueCount} compatibility issue{issueCount > 1 ? "s" : ""}
            </>
          ) : warningCount > 0 ? (
            <>
              <AlertTriangle className="size-4 text-amber" />
              Compatible, with {warningCount} warning{warningCount > 1 ? "s" : ""}
            </>
          ) : (
            <>
              <CheckCircle2 className="size-4 text-gold" />
              No compatibility issues
            </>
          )}
        </span>
        <span className="text-muted-foreground">
          Supports:{" "}
          {platforms.map((p: Platform) => PLATFORM_LABELS[p]).join(" · ")}
        </span>
        {extra}
      </div>
      {verdicts.length > 0 && (
        <ul className="mt-2 space-y-1.5 border-t border-border/40 pt-2">
          {verdicts.map((v, i) => (
            <li key={`${v.rule}-${i}`} className="flex items-start gap-2">
              <VerdictIcon level={v.level} />
              <span
                className={
                  v.level === "incompatible"
                    ? "text-destructive"
                    : v.level === "warning"
                      ? "text-foreground/90"
                      : "text-muted-foreground"
                }
              >
                <VerdictMessage verdict={v} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
