"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, CheckCircle2, ChevronDown } from "lucide-react";
import {
  createPriceAlertAction,
  type PriceAlertState,
} from "@/lib/configurator/actions";
import { authClient } from "@/lib/auth-client";
import { formatPrice } from "@/lib/configurator/format";
import { track } from "@/lib/analytics";
import { Input } from "@/components/ui/input";
import { Expand } from "@/components/motion/expand";

const initialState: PriceAlertState = { status: "idle" };

/** "Watch price" — email capture with purchase intent, fired by the cron job. */
export function PriceAlert({
  productId,
  productSlug,
  categoryId,
  defaultDollars,
}: {
  productId: string;
  productSlug: string;
  categoryId: string;
  defaultDollars: number | null;
}) {
  const [open, setOpen] = useState(false);
  const { data: session } = authClient.useSession();
  const [state, formAction, pending] = useActionState(
    createPriceAlertAction,
    initialState,
  );
  const tracked = useRef(false);

  useEffect(() => {
    if (state.status === "success" && !tracked.current) {
      tracked.current = true;
      track("price_alert_created", {
        product_slug: productSlug,
        threshold_cents: state.thresholdCents,
      });
    }
  }, [state, productSlug]);

  if (state.status === "success") {
    return (
      <p className="mt-3 inline-flex items-start gap-1.5 text-xs text-gold">
        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" />
        <span>
          Watching — we&rsquo;ll email you when it drops below{" "}
          {formatPrice(state.thresholdCents)}. Manage your watches on the{" "}
          <Link
            href="/watchlist"
            className="font-medium underline underline-offset-4 hover:text-gold-soft"
          >
            Watchlist
          </Link>{" "}
          page.
        </span>
      </p>
    );
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-gold"
      >
        <Bell className="size-3.5" />
        Watch price
        <ChevronDown
          className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      <Expand show={open}>
        {session ? (
          <form action={formAction} className="space-y-2.5 pt-3" noValidate>
            <input type="hidden" name="productId" value={productId} />
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden
              className="hidden"
            />
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Below $</span>
              <Input
                name="threshold"
                type="number"
                inputMode="decimal"
                min={1}
                step="1"
                required
                // Default a notch BELOW today's price — defaulting to the
                // current price would fire an alert on the next cron run.
                defaultValue={
                  defaultDollars !== null
                    ? Math.max(1, Math.floor(defaultDollars * 0.9))
                    : undefined
                }
                className="h-9 w-24"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              We&rsquo;ll email {session.user.email}.
            </p>
            {state.status === "error" && state.message && (
              <p className="text-xs text-destructive">{state.message}</p>
            )}
            <button
              type="submit"
              disabled={pending}
              className="inline-flex h-9 w-full items-center justify-center rounded-sm border border-border px-4 text-xs font-semibold uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-gold disabled:opacity-50"
            >
              {pending ? "Saving…" : "Start watching"}
            </button>
            <p className="text-[10px] leading-relaxed text-muted-foreground/70">
              One email when the price drops — unsubscribe link included.
            </p>
          </form>
        ) : (
          <div className="space-y-2.5 pt-3">
            <p className="text-xs text-muted-foreground">
              Price watches live on your account, so alerts only ever go to a
              verified address.
            </p>
            <Link
              href={`/login?next=/parts/${categoryId}/${productSlug}`}
              className="inline-flex h-9 w-full items-center justify-center rounded-sm border border-border px-4 text-xs font-semibold uppercase tracking-[0.12em] text-foreground/80 transition-colors hover:border-gold hover:text-gold"
            >
              Sign in to watch
            </Link>
          </div>
        )}
      </Expand>
    </div>
  );
}
