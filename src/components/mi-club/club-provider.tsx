"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { LucideIcon } from "lucide-react";
import { Camera, HeartHandshake, Layers, MessageCircleHeart, ShoppingBag, Ticket, TriangleAlert } from "lucide-react";
import { hasPendingInstagram, waitForTikTokVerification } from "@/lib/social-verification";
import { useMember } from "@/lib/member-session";
import * as club from "@/lib/club-api";
import type {
  CardDesign,
  ClubActivity,
  ClubAdapter,
  ClubCard,
  ClubReward,
  ClubTier,
  InstagramPost,
  SocialCampaign,
  SpinResult,
  SpinPurchaseInput,
  SpinPurchaseResult,
  SpinState,
  SyncPurchasesResult,
  TicketActivation,
  TicketPromo,
  Voucher,
} from "@/lib/club-api";
import type { Member } from "@/lib/loyalty-api";
import type { GamesApi } from "@/lib/games-api";
import { useClubTheme, type Theme } from "./use-club-theme";
import { blobToDataUrl, squareAvatar } from "./avatar-image";

export type Overlay =
  | { type: "voucher"; id: string }
  | { type: "gallery" }
  | { type: "caja" }
  | { type: "levelup"; from: ClubTier; to: ClubTier }
  | { type: "social"; points: number; title: string }
  | null;

export type Notice = { id: number; icon: LucideIcon; title: string; sub: string };
export type Flight = { id: number; voucher: Voucher; from: DOMRect; to: DOMRect; onDone: () => void };

type ClubData = {
  loading: boolean;
  error: string | null;
  card: ClubCard | null;
  designs: CardDesign[];
  vouchers: Voucher[];
  rewards: ClubReward[];
  activity: ClubActivity | null;
};

/** `live` = backend real con la sesión del socio; `demo` = datos de ejemplo sin login. */
export type ClubMode = "live" | "demo";

type ClubValue = ClubData & {
  member: Member | null;
  sessionLoading: boolean;
  demo: boolean;
  /** Raíz de las rutas del área (`/mi-club` o `/club-mock`). */
  basePath: string;
  /** Arma una ruta dentro del área: `href("wallet")` → `/mi-club/wallet`. */
  href: (sub?: string) => string;
  theme: Theme;
  themeClass: string;
  toggleTheme: () => void;
  activeVouchers: Voucher[];
  reload: () => Promise<void>;
  /** Sincroniza ventas recientes en MarSoft (respetando cooldown del backend). */
  syncPurchases: (options?: { silent?: boolean }) => Promise<SyncPurchasesResult | null>;
  syncingPurchases: boolean;
  lastSyncedAt: string | null;
  /** Ruleta: `null` mientras carga, si falla o si no hay ruleta que mostrar. */
  spins: SpinState | null;
  /** Ya terminó el primer intento de cargar la ruleta (bien o mal). */
  spinsLoaded: boolean;
  reloadSpins: () => Promise<SpinState | null>;
  /** Tirada; no toca `spins` ni la tarjeta: la pantalla refresca al revelar el premio. */
  spin: (idempotencyKey: string) => Promise<SpinResult>;
  buySpin: (idempotencyKey: string, input: SpinPurchaseInput) => Promise<SpinPurchaseResult>;
  /** Campañas de Instagram (087). Vacío si no hay, si falla o si el backend aún no las tiene. */
  socialCampaigns: SocialCampaign[];
  /** Feed de Instagram en Inicio: `null` mientras carga; vacío si falla o no hay conexión. */
  instagramFeed: InstagramPost[] | null;
  /** Raspadito de Navidad: `null` mientras carga, si falla o si no hay promoción. */
  ticketPromo: TicketPromo | null;
  ticketPromoLoaded: boolean;
  /** Bodingo y Palabra del día (spec 153): backend real o mock según el modo. */
  games: GamesApi;
  /** Activa un ticket. Lanza `ClubApiError` (código inexistente, ajeno, pausa…) y refresca intentos. */
  activateTicket: (code: string) => Promise<TicketActivation>;
  /** Copia de un voucher que vuela a la pestaña Wallet; `onDone` al aterrizar. */
  flyToWallet: (voucher: Voucher, from: Element | null | undefined, onDone: () => void) => void;
  /** Pide (o recupera) el código de la campaña. Devuelve el código o null si falló. */
  requestSocialCode: (campaignId: string) => Promise<string | null>;
  verifyTikTokComment: (campaignId: string, signal: AbortSignal, onRetryAfter?: (seconds: number) => void) => Promise<string>;
  redeem: (rewardId: string, from?: Element | null) => Promise<boolean>;
  selectDesign: (designId: string) => Promise<boolean>;
  /** Foto de perfil del socio (en la demo vive solo en este navegador). */
  avatarUrl: string | null;
  /** Recorta, sube y guarda la foto (`null` la quita). Devuelve si salió bien. */
  setAvatar: (file: File | null) => Promise<boolean>;
  overlay: Overlay;
  openOverlay: (overlay: Overlay) => void;
  closeOverlay: () => void;
  notice: Notice | null;
  notify: (icon: LucideIcon, title: string, sub: string) => void;
  flights: Flight[];
  registerWalletTarget: (el: HTMLElement | null) => void;
  demoActions: {
    tierUp: () => void;
    complaint: (from?: Element | null) => void;
    toggleVisits: () => void;
    purchase: () => void;
    socialComment: () => void;
  } | null;
};

const ClubCtx = createContext<ClubValue | null>(null);

export function useClub(): ClubValue {
  const value = useContext(ClubCtx);
  if (!value) throw new Error("useClub debe usarse dentro de <ClubProvider>.");
  return value;
}

const EMPTY: ClubData = { loading: true, error: null, card: null, designs: [], vouchers: [], rewards: [], activity: null };
const TIER_KEY = (memberId: string) => `bodega-club-tier:${memberId}`;
const DEMO_AVATAR_KEY = "bodega-club-avatar:demo";
const SOCIAL_POLL_MS = 5_000;
type SeenTier = Pick<ClubTier, "rank" | "name" | "skin">;

function readSeenTier(raw: string | null): SeenTier | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SeenTier>;
    return typeof parsed.rank === "number" && parsed.name && parsed.skin
      ? { rank: parsed.rank, name: parsed.name, skin: parsed.skin }
      : null;
  } catch {
    return null; // formato viejo (solo el número): se toma como primera visita
  }
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export function ClubProvider({
  children,
  mode,
  basePath,
}: {
  children: ReactNode;
  mode: ClubMode;
  basePath: string;
}) {
  const session = useMember();
  const demo = mode === "demo";
  const member = demo ? club.DEMO_MEMBER : session.member;
  const { theme, toggleTheme } = useClubTheme();
  const [data, setData] = useState<ClubData>(EMPTY);
  const [spins, setSpins] = useState<SpinState | null>(null);
  const [spinsLoaded, setSpinsLoaded] = useState(false);
  const [socialCampaigns, setSocialCampaigns] = useState<SocialCampaign[]>([]);
  const socialRef = useRef<SocialCampaign[]>([]);
  const [instagramFeed, setInstagramFeed] = useState<InstagramPost[] | null>(null);
  const [ticketPromo, setTicketPromo] = useState<TicketPromo | null>(null);
  const [ticketPromoLoaded, setTicketPromoLoaded] = useState(false);
  const [syncingPurchases, setSyncingPurchases] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const syncInFlightRef = useRef(false);
  const syncCooldownUntilRef = useRef(0);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [flights, setFlights] = useState<Flight[]>([]);
  const noticeTimer = useRef<number | undefined>(undefined);
  const seq = useRef(0);
  const walletTargets = useRef(new Set<HTMLElement>());
  const [demoAvatar, setDemoAvatar] = useState<string | null>(null);

  useEffect(() => {
    if (!demo) return;
    try {
      setDemoAvatar(localStorage.getItem(DEMO_AVATAR_KEY));
    } catch {
      // Sin storage la demo arranca sin foto.
    }
  }, [demo]);

  const { authedRequest } = session;
  const adapter = useMemo<ClubAdapter>(
    () => (demo ? club.createMockClubAdapter(club.DEMO_MEMBER) : club.createLiveClubAdapter(authedRequest)),
    [authedRequest, demo],
  );

  const notify = useCallback((icon: LucideIcon, title: string, sub: string) => {
    seq.current += 1;
    setNotice({ id: seq.current, icon, title, sub });
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(null), 3800);
  }, []);

  const load = useCallback(async () => {
    if (!member) return;
    try {
      const [card, designs, vouchers, rewards, activity] = await Promise.all([
        adapter.getCard(),
        adapter.listDesigns(),
        adapter.listVouchers(),
        adapter.listRewards(),
        adapter.getActivity(),
      ]);
      setData({ loading: false, error: null, card, designs, vouchers, rewards, activity });
    } catch (error) {
      setData((d) => ({ ...d, loading: false, error: errorMessage(error, "No pudimos cargar tu cuenta. Intenta de nuevo.") }));
    }
  }, [adapter, member]);

  // Aparte de `load`: si la ruleta falla (o el backend aún no la tiene) el resto del club sigue.
  const loadSpins = useCallback(async () => {
    if (!member) return null;
    try {
      const next = await adapter.getSpins();
      setSpins(next);
      return next;
    } catch {
      setSpins(null);
      return null;
    } finally {
      setSpinsLoaded(true);
    }
  }, [adapter, member]);

  // Aparte, como la ruleta: sin campañas (o con el backend 087 aún sin desplegar) el club sigue igual.
  const loadSocial = useCallback(async (strict = false) => {
    if (!member) return [];
    try {
      const next = await adapter.listSocialCampaigns();
      const before = socialRef.current;
      socialRef.current = next;
      setSocialCampaigns(next);
      const awarded = (campaign: SocialCampaign) => campaign.participations
        ? campaign.participations.reduce((sum, item) => sum + item.awardedPoints, 0)
        : campaign.participationStatus === 'completed' ? campaign.points : 0;
      return next.flatMap((campaign) => {
        const previous = before.find((item) => item.id === campaign.id);
        const delta = previous ? awarded(campaign) - awarded(previous) : 0;
        return delta > 0 ? [{ ...campaign, points: delta }] : [];
      });
    } catch (error) {
      if (strict) throw error;
      return [];
    }
  }, [adapter, member]);

  // Aparte, como la ruleta: sin raspadito (o sin backend) el club sigue igual.
  const loadTicketPromo = useCallback(async () => {
    if (!member) return;
    try {
      setTicketPromo(await adapter.getTicketPromo());
    } catch {
      setTicketPromo(null);
    } finally {
      setTicketPromoLoaded(true);
    }
  }, [adapter, member]);

  const syncPurchases = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}): Promise<SyncPurchasesResult | null> => {
      if (!member || syncInFlightRef.current) return null;
      const now = Date.now();
      if (silent && now < syncCooldownUntilRef.current) return null;

      syncInFlightRef.current = true;
      setSyncingPurchases(true);
      try {
        const result = await adapter.syncPurchases();
        if (result.lastSyncedAt) setLastSyncedAt(result.lastSyncedAt);
        if (result.retryAfterSeconds > 0) {
          syncCooldownUntilRef.current = Date.now() + result.retryAfterSeconds * 1000;
        } else if (result.synced) {
          syncCooldownUntilRef.current = Date.now() + 120_000;
        }

        const hasUpdates =
          result.newPurchases > 0 || result.pointsEarned > 0 || result.spinsEarned > 0;
        if (hasUpdates) {
          await Promise.all([load(), loadSpins()]);
          const compraLabel =
            result.newPurchases === 1 ? "1 compra nueva" : `${result.newPurchases} compras nuevas`;
          if (result.pointsEarned > 0) {
            notify(
              ShoppingBag,
              `¡Sumaste +${result.pointsEarned} pts!`,
              result.newPurchases > 0
                ? `Registramos ${compraLabel} en tu actividad.`
                : "Ya actualizamos tu saldo y actividad.",
            );
          } else {
            notify(ShoppingBag, "Compras actualizadas", `Registramos ${compraLabel} en tu actividad.`);
          }
        } else if (!silent) {
          if (result.throttled) {
            notify(
              ShoppingBag,
              "Actualizado hace poco",
              `Puedes volver a consultar en ${result.retryAfterSeconds}s.`,
            );
          } else if (result.synced) {
            notify(ShoppingBag, "Todo al día", "No encontramos compras nuevas todavía.");
          } else {
            notify(TriangleAlert, "No pudimos consultar caja", "Intenta de nuevo en unos minutos.");
          }
        }
        return result;
      } catch (error) {
        if (!silent) {
          notify(
            TriangleAlert,
            "No pudimos actualizar tus compras",
            errorMessage(error, "Intenta de nuevo en un momento."),
          );
        }
        return null;
      } finally {
        syncInFlightRef.current = false;
        setSyncingPurchases(false);
      }
    },
    [adapter, load, loadSpins, member, notify],
  );

  useEffect(() => {
    void load();
    void loadSpins();
    void loadSocial();
    void loadTicketPromo();
    if (!demo) void syncPurchases({ silent: true });
  }, [demo, load, loadSocial, loadSpins, loadTicketPromo, syncPurchases]);

  // Al volver a la pestaña, verifica en segundo plano si hubo compras nuevas (respetando cooldown).
  useEffect(() => {
    if (demo || !member) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void syncPurchases({ silent: true });
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [demo, member, syncPurchases]);

  // Decorativo: si falla, Inicio simplemente no muestra el feed.
  useEffect(() => {
    if (!member) return;
    adapter.listInstagramFeed().then(setInstagramFeed, () => setInstagramFeed([]));
  }, [adapter, member]);

  // Con Instagram pendiente se consulta al volver y cada pocos segundos con la pestaña
  // visible (puede comentar desde otro teléfono). Los puntos solo se muestran cuando el backend los confirma.
  useEffect(() => {
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      if (!socialRef.current.some(hasPendingInstagram)) return;
      const credited = await loadSocial();
      if (credited.length === 0) return;
      const points = credited.reduce((sum, c) => sum + c.points, 0);
      setOverlay({ type: "social", points, title: credited[0].title });
      void load();
    };
    const handler = () => void check();
    const id = window.setInterval(handler, SOCIAL_POLL_MS);
    document.addEventListener("visibilitychange", handler);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", handler);
    };
  }, [load, loadSocial]);

  const reload = useCallback(async () => {
    await Promise.all([load(), loadSpins(), loadSocial()]);
  }, [load, loadSocial, loadSpins]);

  const requestSocialCode = useCallback(
    async (campaignId: string) => {
      try {
        const result = await adapter.requestSocialCode(campaignId);
        await loadSocial();
        return result.code;
      } catch (error) {
        notify(TriangleAlert, "No pudimos darte tu código", errorMessage(error, "Intenta de nuevo en un momento."));
        await loadSocial();
        return null;
      }
    },
    [adapter, loadSocial, notify],
  );

  const verifyTikTokComment = useCallback(async (campaignId: string, signal: AbortSignal, onRetryAfter?: (seconds: number) => void): Promise<string> => {
    const pollingSignal = AbortSignal.any([signal, AbortSignal.timeout(5 * 60_000)]);
    try {
      const initial = await adapter.verifyTikTokComment(campaignId, pollingSignal);
      const job = await waitForTikTokVerification(initial, () => adapter.getTikTokVerification(campaignId, initial.id, pollingSignal), pollingSignal);
      signal.throwIfAborted();
      const credited = await loadSocial(true);
      const campaign = socialRef.current.find((item) => item.id === campaignId);
      const done = campaign?.participations
        ? campaign.participations.some((item) => item.network === "tiktok" && item.status === "completed")
        : campaign?.participationStatus === "completed";
      if (credited.length > 0) {
        setOverlay({ type: "social", points: credited.reduce((sum, item) => sum + item.points, 0), title: credited[0].title });
        await load();
      } else if (done) {
        await load();
      }
      if (!done && job?.nextVerificationAt) onRetryAfter?.(Math.max(0, Math.ceil((Date.parse(job.nextVerificationAt) - Date.now()) / 1_000)));
      if (done) return "¡Comentario verificado! Tus puntos ya están acreditados.";
      if (!job) return "La verificación sigue en curso. Puedes revisar el resultado más tarde.";
      if (job.status === "failed" || job.status === "unknown") return "No pudimos completar la verificación. Intenta de nuevo más tarde.";
      return "No encontramos tu comentario. Revisa que incluya tu código y vuelve a verificar más tarde.";
    } catch (error) {
      if (signal.aborted) return "";
      if (pollingSignal.aborted) return "La verificación sigue en curso. Puedes revisar el resultado más tarde.";
      if (error instanceof club.ClubApiError && error.retryAfterSeconds) onRetryAfter?.(error.retryAfterSeconds);
      return errorMessage(error, "No pudimos verificar tu comentario. Intenta de nuevo más tarde.");
    }
  }, [adapter, load, loadSocial]);

  const buySpin = useCallback((key: string, input: SpinPurchaseInput) => adapter.buySpin(key, input), [adapter]);

  const spin = useCallback((idempotencyKey: string) => adapter.spin(idempotencyKey), [adapter]);

  const activateTicket = useCallback(
    async (code: string) => {
      try {
        const result = await adapter.activateTicket(code);
        setTicketPromo(result.promo);
        return result;
      } catch (error) {
        // Intentos restantes y pausa los decide el servidor.
        void loadTicketPromo();
        throw error;
      }
    },
    [adapter, loadTicketPromo],
  );

  // Subida de nivel: se compara el rango actual con el último que vio este socio.
  const card = data.card;
  useEffect(() => {
    if (!card || !member) return;
    try {
      const key = TIER_KEY(`${mode}:${member.id}`);
      const seen = readSeenTier(localStorage.getItem(key));
      const current: SeenTier = { rank: card.tier.rank, name: card.tier.name, skin: card.tier.skin };
      localStorage.setItem(key, JSON.stringify(current));
      if (seen && seen.rank < card.tier.rank) {
        const from: ClubTier = { ...seen, minLifetimePoints: 0, perk: null };
        setOverlay({ type: "levelup", from, to: card.tier });
      }
    } catch {
      // Sin storage no hay animación de subida, pero la tarjeta ya muestra el nivel nuevo.
    }
  }, [card, member, mode]);

  const registerWalletTarget = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    walletTargets.current.add(el);
  }, []);

  const flyToWallet = useCallback((voucher: Voucher, from: Element | null | undefined, onDone: () => void) => {
    const targets = [...walletTargets.current].filter((el) => el.isConnected);
    const target = targets.map((el) => el.getBoundingClientRect()).find((r) => r.width > 0);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!from || !target || reduce) {
      onDone();
      return;
    }
    seq.current += 1;
    const id = seq.current;
    setFlights((f) => [
      ...f,
      {
        id,
        voucher,
        from: from.getBoundingClientRect(),
        to: target,
        onDone: () => {
          setFlights((list) => list.filter((x) => x.id !== id));
          onDone();
        },
      },
    ]);
  }, []);

  const redeem = useCallback(
    async (rewardId: string, from?: Element | null) => {
      try {
        const voucher = await adapter.redeemReward(rewardId);
        notify(Ticket, "Guardado en tu Wallet", `${voucher.title}. Vence en 24 horas.`);
        flyToWallet(voucher, from, () => void load());
        return true;
      } catch (error) {
        notify(TriangleAlert, "No pudimos hacer el canje", errorMessage(error, "Intenta de nuevo en un momento."));
        return false;
      }
    },
    [adapter, flyToWallet, load, notify],
  );

  const selectDesign = useCallback(
    async (designId: string) => {
      try {
        const next = await adapter.selectDesign(designId);
        setData((d) => ({ ...d, card: next }));
        const name = data.designs.find((x) => x.id === designId)?.name ?? "tu nuevo diseño";
        notify(Layers, `Tu tarjeta ahora usa ${name}`, "Puedes cambiarla cuando quieras desde Perfil.");
        return true;
      } catch (error) {
        notify(TriangleAlert, "No pudimos cambiar el diseño", errorMessage(error, "Intenta de nuevo."));
        return false;
      }
    },
    [adapter, data.designs, notify],
  );

  const { setAvatar: saveSessionAvatar } = session;
  const setAvatar = useCallback(
    async (file: File | null) => {
      try {
        const image = file ? await squareAvatar(file) : null;
        if (demo) {
          const url = image ? await blobToDataUrl(image) : null;
          setDemoAvatar(url);
          try {
            if (url) localStorage.setItem(DEMO_AVATAR_KEY, url);
            else localStorage.removeItem(DEMO_AVATAR_KEY);
          } catch {
            // La foto queda solo en memoria si el navegador no deja guardarla.
          }
        } else {
          await saveSessionAvatar(image);
        }
        notify(Camera, file ? "Foto de perfil lista" : "Quitamos tu foto", file ? "Así te verán en el club." : "Volvemos a tus iniciales.");
        return true;
      } catch (error) {
        const status = (error as { status?: number } | null)?.status;
        // 404/405: bodega-api 085 implementado pero aún no desplegado a producción.
        const sub = status === 404 || status === 405 ? "Las fotos de perfil llegan muy pronto." : errorMessage(error, "Intenta de nuevo en un momento.");
        notify(TriangleAlert, "No pudimos guardar tu foto", sub);
        return false;
      }
    },
    [demo, notify, saveSessionAvatar],
  );

  const demoActions = useMemo(() => {
    const actions = adapter.demo;
    if (!actions) return null;
    return {
      tierUp: () => {
        if (actions.tierUp()) void load();
      },
      complaint: (from?: Element | null) => {
        const voucher = actions.complaintGift();
        if (!voucher) return;
        notify(HeartHandshake, "La Bodega te regaló un postre", `${voucher.note}. Ya está en tu Wallet.`);
        flyToWallet(voucher, from, () => void load());
      },
      toggleVisits: () => {
        actions.toggleVisits();
        void load();
      },
      purchase: () => {
        const won = actions.purchase();
        notify(ShoppingBag, won ? "¡Ganaste una tirada!" : "Compra registrada", won ? "Entra a la ruleta y gira." : "Suma una compra hacia tu próxima tirada.");
        void loadSpins();
      },
      socialComment: () => {
        const campaign = actions.socialComment();
        if (!campaign) {
          notify(MessageCircleHeart, "Primero pide tu código", "Ve a Inicio, abre la campaña y toca «Obtener mi código».");
          return;
        }
        setOverlay({ type: "social", points: campaign.points, title: campaign.title });
        void load();
        void loadSocial();
      },
    };
  }, [adapter, flyToWallet, load, loadSocial, loadSpins, notify]);

  const href = useCallback(
    (sub?: string) => (sub ? `${basePath}/${sub.replace(/^\//, "")}` : basePath),
    [basePath],
  );

  const activeVouchers = useMemo(
    () =>
      data.vouchers
        .filter((v) => v.status === "active")
        .sort((a, b) => new Date(a.expiresAt).getTime() - new Date(b.expiresAt).getTime()),
    [data.vouchers],
  );

  const value: ClubValue = {
    ...data,
    member,
    sessionLoading: demo ? false : session.loading,
    demo,
    basePath,
    href,
    theme,
    themeClass: theme === "day" ? "mc2 day" : "mc2",
    toggleTheme,
    activeVouchers,
    reload,
    syncPurchases,
    syncingPurchases,
    lastSyncedAt,
    spins,
    spinsLoaded,
    reloadSpins: loadSpins,
    buySpin,
    spin,
    socialCampaigns,
    instagramFeed,
    requestSocialCode,
    verifyTikTokComment,
    ticketPromo,
    ticketPromoLoaded,
    activateTicket,
    games: adapter.games,
    flyToWallet,
    redeem,
    selectDesign,
    avatarUrl: demo ? demoAvatar : (member?.avatarUrl ?? null),
    setAvatar,
    overlay,
    openOverlay: setOverlay,
    closeOverlay: () => setOverlay(null),
    notice,
    notify,
    flights,
    registerWalletTarget,
    demoActions,
  };

  return <ClubCtx.Provider value={value}>{children}</ClubCtx.Provider>;
}
