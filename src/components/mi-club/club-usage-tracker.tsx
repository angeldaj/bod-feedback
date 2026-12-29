"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useMember } from "@/lib/member-session";
import { recordClubUsage, LoyaltyApiError } from "@/lib/loyalty-api";
import { createUsageTracker, usageSection, type ClubUsageEvent } from "@/lib/club-usage";

// Module lifetime matches this document; survives StrictMode and shell remounts.
const tracker = createUsageTracker(() => crypto.randomUUID());

/** Invisible, best-effort first-party measurement for authenticated Mi Club only. */
export function ClubUsageTracker() {
  const pathname = usePathname();
  const { member, accessToken, loading, authedRequest } = useMember();
  const identity = !loading && member && accessToken ? member.id : null;
  useEffect(() => {
    const observe = () => {
      const events = tracker.observe(identity, usageSection(pathname), document.visibilityState === "visible");
      const send = async (event: ClubUsageEvent, attempt = 0): Promise<void> => {
        if (tracker.identity() !== identity || !identity) return;
        try {
          await authedRequest((token) => tracker.identity() === identity
            ? recordClubUsage(token, event) : Promise.resolve());
        } catch (error) {
          // Permanent errors must never be retried. No offline persistence or UI errors.
          if (attempt >= 1 || (error instanceof LoyaltyApiError && error.status < 500)) return;
          setTimeout(() => { void send(event, attempt + 1); }, 1000);
        }
      };
      for (const event of events) void send(event);
    };
    observe();
    document.addEventListener("visibilitychange", observe);
    window.addEventListener("focus", observe);
    return () => {
      document.removeEventListener("visibilitychange", observe);
      window.removeEventListener("focus", observe);
    };
  }, [identity, pathname, authedRequest]);
  return null;
}

