"use client";

import { useEffect, useRef } from "react";
import { usePostHog } from "posthog-js/react";
import { authClient } from "@/lib/auth-client";

/**
 * Ties signed-in users' events to a stable person profile. With cookieless
 * `memory` persistence every visit is otherwise a fresh anonymous person —
 * identify on session, reset on sign-out so profiles never bleed across
 * accounts on a shared machine.
 */
export function IdentifyUser() {
  const ph = usePostHog();
  const { data: session } = authClient.useSession();
  const identifiedAs = useRef<string | null>(null);

  useEffect(() => {
    if (!ph) return;
    if (session) {
      if (identifiedAs.current !== session.user.id) {
        ph.identify(session.user.id, {
          email: session.user.email,
          name: session.user.name,
        });
        identifiedAs.current = session.user.id;
      }
    } else if (identifiedAs.current) {
      ph.reset();
      identifiedAs.current = null;
    }
  }, [ph, session]);

  return null;
}
