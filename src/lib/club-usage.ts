export const CLUB_USAGE_ROUTES = {
  "/mi-club": "home", "/mi-club/wallet": "wallet", "/mi-club/canjear": "rewards",
  "/mi-club/actividad": "activity", "/mi-club/perfil": "profile",
  "/mi-club/minijuegos": "games", "/mi-club/ruleta": "wheel",
  "/mi-club/palabra": "word", "/mi-club/bodingo": "bodingo",
  "/mi-club/raspadito": "scratch", "/mi-club/pedidos": "orders",
} as const;
export type UsageSection = typeof CLUB_USAGE_ROUTES[keyof typeof CLUB_USAGE_ROUTES];
export type ClubUsageEvent = { eventId: string; kind: "open" | "view"; section: UsageSection };
export function usageSection(path: string): UsageSection | null {
  const normalized = path.split(/[?#]/)[0].replace(/\/$/, "") || "/";
  return CLUB_USAGE_ROUTES[normalized as keyof typeof CLUB_USAGE_ROUTES] ?? null;
}
/** One instance per document. Observation is independent of React mount cycles. */
export function createUsageTracker(uuid: () => string, clock: () => Date = () => new Date()) {
  let identity: string | null = null;
  let opened = false;
  let lastSection: UsageSection | null = null;
  let lastDay: string | null = null;
  return {
    identity: () => identity,
    observe(memberId: string | null, section: UsageSection | null, visible: boolean): ClubUsageEvent[] {
      if (identity !== memberId) { identity = memberId; opened = false; lastSection = null; lastDay = null; }
      if (!identity || !visible || !section) return [];
      const events: ClubUsageEvent[] = [];
      const day = new Date(clock().getTime() - 4 * 3_600_000).toISOString().slice(0, 10);
      if (!opened) { events.push({ eventId: uuid(), kind: "open", section }); opened = true; }
      if (section !== lastSection || day !== lastDay) { events.push({ eventId: uuid(), kind: "view", section }); lastSection = section; lastDay = day; }
      return events;
    },
  };
}

