import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Label } from "@/components/ui/label";

/* ------------------------------------------------------------------ */
/* House button + control classes (copied from contact-form.tsx)      */
/* ------------------------------------------------------------------ */

/** Primary: gold fill + border, inverts to transparent + gold text on hover. */
export const primaryButtonClasses =
  "group inline-flex h-12 w-full items-center justify-center gap-2 rounded-sm border border-gold bg-gold px-8 text-base font-semibold uppercase tracking-[0.12em] text-white transition-all duration-300 hover:bg-transparent hover:text-gold disabled:opacity-50 md:w-auto";

/** Secondary: border, gold border + brighter text on hover. */
export const secondaryButtonClasses =
  "group inline-flex h-10 items-center gap-2 rounded-sm border border-border px-6 text-sm font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-foreground";

/** Compact secondary for table toolbars, row actions, sign-out. */
export const smallButtonClasses =
  "inline-flex h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded-sm border border-border px-3 text-xs font-medium uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-foreground disabled:pointer-events-none disabled:opacity-50";

/** Compact destructive variant for delete actions. */
export const dangerButtonClasses =
  "inline-flex h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded-sm border border-destructive/40 px-3 text-xs font-medium uppercase tracking-[0.12em] text-destructive transition-colors hover:border-destructive disabled:pointer-events-none disabled:opacity-50";

/** Native select styling (from the contact form's budget select). */
export const selectClasses =
  "h-10 w-full rounded-sm border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40";

/** Checkbox pill label (from the contact form's audience radios). */
export const checkLabelClasses =
  "flex cursor-pointer items-center gap-2 rounded-sm border border-border bg-card px-3 py-2 text-sm font-medium transition-colors hover:border-gold/60 has-[input:checked]:border-gold has-[input:checked]:bg-gold/5";

/* ------------------------------------------------------------------ */
/* Small form pieces                                                  */
/* ------------------------------------------------------------------ */

export function Field({
  label,
  htmlFor,
  error,
  help,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  help?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor} className="label-spaced text-muted-foreground">
        {label}
      </Label>
      {children}
      {help && <FieldHelp>{help}</FieldHelp>}
      {error && <FieldError>{error}</FieldError>}
    </div>
  );
}

/**
 * Table-style form row: label left, input right (per Gray — faster to fill
 * than stacked fields). Stack collapses on small screens.
 */
export function RowField({
  label,
  htmlFor,
  error,
  help,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  help?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5 border-b border-border/40 py-3 last:border-0 sm:grid-cols-[170px_1fr] sm:gap-4">
      <Label
        htmlFor={htmlFor}
        className="label-spaced text-muted-foreground sm:pt-2.5"
      >
        {label}
      </Label>
      <div className="max-w-xl space-y-1.5">
        {children}
        {help && <FieldHelp>{help}</FieldHelp>}
        {error && <FieldError>{error}</FieldError>}
      </div>
    </div>
  );
}

export function FieldHelp({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-muted-foreground">{children}</p>;
}

export function FieldError({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-destructive">{children}</p>;
}

export function ErrorBanner({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-sm border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

export function SuccessBanner({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-sm border border-gold/40 bg-gold/5 px-4 py-3 text-sm text-foreground">
      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-gold" />
      <span>{children}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Value helpers for `values`-driven re-renders                       */
/* ------------------------------------------------------------------ */

export function str(v: string | string[] | undefined): string {
  return typeof v === "string" ? v : "";
}

export function arr(v: string | string[] | undefined): string[] {
  return Array.isArray(v) ? v : [];
}
