"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Dialog } from "@base-ui/react/dialog";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CircleAlert, Clock3, Gift, RotateCw, Sparkles, Wallet, X } from "lucide-react";
import { useMember } from "@/lib/member-session";
import { request, type Voucher, type SpinSegment } from "@/lib/club-api";
import { useClub } from "./club-provider";
import { expiryLabel } from "./club-visuals";
import { playConfetti } from "./sounds";
import { Wheel, segmentTone, useWheelSpin } from "./wheel";
import "./launch-dialog.css";

interface LaunchState {
  title: string;
  winningTemplateId: string | null;
  entry: {
    position: number;
    tier: "top_voucher" | "launch_wheel";
    spinStatus: "not_applicable" | "pending" | "spun";
    prizeLabel: string;
    spinPrizeLabel: string | null;
  } | null;
  prizes: { templateId: string; label: string }[];
  voucher: Voucher | null;
}

const EASE = [0.22, 1, 0.36, 1] as const;
const CONFETTI_COLORS = ["#f2cd86", "#e9b95d", "#ff8a5f", "#fff3d6", "#d98652"];
const SEGMENT_COLORS = ["crema", "mostaza", "trigo", "frambuesa", "oro"] as const;
const SEGMENT_ICONS = ["croissant", "coffee", "cake", "juice", "star"] as const;

const LaunchContext = createContext<{ state: LaunchState | null; openWheel: () => void } | null>(null);
const campaignPath = "/loyalty/me/launch-campaign";
const hasSpin = (state: LaunchState) =>
  state.entry?.tier === "launch_wheel" && state.entry.spinStatus === "pending";
const prizeTitle = (state: LaunchState) =>
  state.voucher?.title ?? state.entry?.spinPrizeLabel ?? state.entry?.prizeLabel;

function buzz(pattern: number | number[]) {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(pattern);
    }
  } catch {
    // La vibración es un detalle opcional.
  }
}

export function LaunchCampaign({ children }: { children: ReactNode }) {
  const { authedRequest } = useMember();
  const { demo, href, reload, themeClass } = useClub();
  const [state, setState] = useState<LaunchState | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [justWon, setJustWon] = useState(false);
  const lookup = useRef<AbortController | null>(null);
  const inFlight = useRef(false);
  const attempt = useRef<string | null>(null);
  const rotorRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<SVGSVGElement>(null);
  const spinBtnRef = useRef<HTMLButtonElement>(null);
  const walletLinkRef = useRef<HTMLAnchorElement>(null);
  const reduce = useReducedMotion();
  const animation = useWheelSpin({ count: state?.prizes.length || 5, rotorRef, pointerRef });

  useEffect(() => {
    if (demo) return;
    async function check() {
      if (document.hidden || inFlight.current) return;
      lookup.current?.abort();
      const controller = new AbortController();
      lookup.current = controller;
      try {
        const result = await authedRequest((token) =>
          request<LaunchState>(campaignPath, token, { signal: controller.signal, cache: "no-store" }),
        );
        if (controller.signal.aborted) return;
        setState(result);
        setOpen((wasOpen) => hasSpin(result) || (wasOpen && result.entry?.spinStatus === "spun"));
      } catch {
        // La campaña es opcional. Volvemos a consultarla al regresar o recuperar la conexión.
      }
    }
    void check();
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    return () => {
      lookup.current?.abort();
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
    };
  }, [authedRequest, demo]);

  function close() {
    if (inFlight.current) return;
    lookup.current?.abort();
    setOpen(false);
    setError(null);
    setJustWon(false);
  }

  async function spin() {
    if (inFlight.current || !state || !hasSpin(state)) return;
    inFlight.current = true;
    lookup.current?.abort();
    setBusy(true);
    setError(null);
    buzz(8);
    try {
      attempt.current ??= crypto.randomUUID();
      const key = attempt.current;
      if (!reduce) animation.start();
      const result = await authedRequest((token) =>
        request<LaunchState>(campaignPath + "/spin", token, {
          method: "POST",
          headers: { "Idempotency-Key": key },
        }),
      );
      const index = result.prizes.findIndex((p) => p.templateId === result.winningTemplateId);
      if (index >= 0 && !reduce) await animation.land(index);
      else animation.snap(Math.max(0, index));
      buzz([18, 60, 28]);
      if (!reduce) playConfetti();
      setJustWon(true);
      setState(result);
      void reload();
    } catch (error) {
      animation.snap(0);
      setError(error instanceof Error ? error.message : "No pudimos completar el giro. Reintenta.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  const pending = Boolean(state && hasSpin(state));
  const segments = state ? launchSegments(state) : [];

  return (
    <LaunchContext.Provider value={{ state, openWheel: () => setOpen(true) }}>
      {children}
      {open && state?.entry && (
        <Dialog.Root open onOpenChange={(next) => { if (!next) close(); }}>
          <Dialog.Portal>
            <Dialog.Backdrop className={`${themeClass} mc2-backdrop launch-backdrop`} />
            <Dialog.Popup
              className={`${themeClass} mc2-sheet launch-sheet`}
              initialFocus={pending ? spinBtnRef : walletLinkRef}
            >
              <span className="grab" aria-hidden="true" />

              <div className="launch-top">
                <LaunchPosition position={state.entry.position} />
                <Dialog.Close
                  className="icon-btn launch-close"
                  aria-label="Cerrar ventana"
                  disabled={busy}
                >
                  <X aria-hidden="true" />
                </Dialog.Close>
              </div>

              <div className="launch-head">
                <Dialog.Title render={<h2 className="launch-title" />}>
                  {state.title}
                </Dialog.Title>
                <Dialog.Description className={pending ? "launch-desc" : "launch-desc launch-desc-won"}>
                  {pending
                    ? "Tienes una tirada exclusiva. Gira para descubrir tu producto gratis."
                    : `Tu premio: ${prizeTitle(state)}`}
                </Dialog.Description>
              </div>

              <AnimatePresence mode="wait" initial={false}>
                {pending ? (
                  <motion.div
                    key="wheel-stage"
                    className="launch-stage"
                    initial={reduce ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduce ? undefined : { opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.24, ease: EASE }}
                  >
                    <div className="launch-wheel-frame" data-spinning={busy || undefined}>
                      <span className="launch-wheel-halo" aria-hidden="true" />
                      <Wheel
                        segments={segments}
                        rotorRef={rotorRef}
                        pointerRef={pointerRef}
                      />
                    </div>

                    {segments.length > 0 && (
                      <div className="launch-prizes">
                        <span className="launch-prizes-label">
                          {segments.length} productos gratis · 1 tirada segura
                        </span>
                        <ul className="launch-prize-list" aria-label="Premios posibles">
                          {segments.map((seg) => (
                            <li key={seg.id} className="launch-prize-chip">
                              <span
                                className={`launch-prize-dot ${segmentTone(seg.color)}`}
                                aria-hidden="true"
                              />
                              {seg.label}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {error && (
                      <p className="launch-error" role="alert">
                        <CircleAlert aria-hidden="true" />
                        <span>{error}</span>
                      </p>
                    )}

                    <div className="launch-actions">
                      <button
                        ref={spinBtnRef}
                        type="button"
                        className="btn btn-pop btn-block launch-spin-btn"
                        disabled={busy}
                        data-busy={busy || undefined}
                        onClick={() => void spin()}
                      >
                        <RotateCw size={18} className="launch-spin-icon" aria-hidden="true" />
                        {busy ? "Girando…" : "Girar mi premio de lanzamiento"}
                      </button>
                      <Dialog.Close
                        className="btn btn-ghost btn-block launch-later-btn"
                        disabled={busy}
                      >
                        Más tarde
                      </Dialog.Close>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="won-stage"
                    className="launch-won"
                    initial={reduce ? false : { opacity: 0, y: 12, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.34, ease: EASE }}
                  >
                    {justWon && !reduce && <LaunchConfetti />}

                    <div className="ticket launch-ticket">
                      <div className="t-main">
                        <span className="t-chip">
                          <Sparkles aria-hidden="true" />
                          Premio de lanzamiento · Gratis
                        </span>
                        <h3 className="launch-ticket-title">{prizeTitle(state)}</h3>
                        {state.voucher && (
                          <div className="launch-ticket-meta">
                            {state.voucher.expiresAt && (
                              <span>
                                <Clock3 aria-hidden="true" />
                                {expiryLabel(state.voucher.expiresAt)}
                              </span>
                            )}
                            {state.voucher.code && (
                              <span className="launch-ticket-code">{state.voucher.code}</span>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="t-perf" aria-hidden="true" />
                      <div className="launch-ticket-stub">
                        <Wallet aria-hidden="true" />
                        <p role="status">
                          Tu premio ya está en la Wallet. Muéstralo en caja para canjearlo.
                        </p>
                      </div>
                    </div>

                    {error && (
                      <p className="launch-error" role="alert">
                        <CircleAlert aria-hidden="true" />
                        <span>{error}</span>
                      </p>
                    )}

                    <div className="launch-actions">
                      <Link
                        ref={walletLinkRef}
                        href={href("wallet")}
                        className="btn btn-pop btn-block"
                        onClick={close}
                      >
                        <Wallet size={18} aria-hidden="true" />
                        Ver en mi Wallet
                      </Link>
                      <Dialog.Close className="btn btn-ghost btn-block">
                        Cerrar
                      </Dialog.Close>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      )}
    </LaunchContext.Provider>
  );
}

function LaunchConfetti() {
  const [pieces] = useState(() =>
    Array.from({ length: 24 }, (_, i) => ({
      x: (Math.random() - 0.5) * 320,
      y: -(70 + Math.random() * 140),
      r: Math.random() * 540 - 270,
      delay: Math.random() * 0.12,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    })),
  );

  return (
    <div className="launch-confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <motion.span
          key={i}
          style={{ background: p.color }}
          initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
          animate={{
            x: [0, p.x * 0.6, p.x],
            y: [0, p.y, p.y + 260],
            rotate: p.r,
            opacity: [1, 1, 0],
          }}
          transition={{ duration: 1.6, delay: p.delay, ease: "easeOut", times: [0, 0.35, 1] }}
        />
      ))}
    </div>
  );
}

function launchSegments(state: LaunchState): SpinSegment[] {
  return state.prizes.map((prize, index) => ({
    id: prize.templateId,
    label: prize.label,
    prizeType: "voucher",
    color: SEGMENT_COLORS[index % SEGMENT_COLORS.length],
    icon: SEGMENT_ICONS[index % SEGMENT_ICONS.length],
    order: index + 1,
  }));
}

function LaunchPosition({ position }: { position: number }) {
  return (
    <span className="launch-rank-pill">
      <Gift size={15} aria-hidden="true" />
      Puesto #{String(position).padStart(2, "0")} de 100
    </span>
  );
}

export function LaunchMemberCard({ compact = false }: { compact?: boolean }) {
  const launch = useContext(LaunchContext);
  const { href } = useClub();
  if (!launch?.state?.entry) return null;
  const state = launch.state;
  const entry = launch.state.entry;
  const pending = hasSpin(state);
  const buttonClass = compact ? "btn btn-pop btn-sm launch-card-cta" : "btn btn-pop launch-card-cta";
  return (
    <section
      className={`tile launch-card${compact ? " compact" : ""}`}
      aria-label="Tu premio de lanzamiento"
    >
      <div className="launch-card-head">
        <LaunchPosition position={entry.position} />
        <h2>{state.title}</h2>
        <p>
          {pending
            ? "Ganaste una tirada exclusiva: cinco productos gratis, 20 % de probabilidad cada uno."
            : `Tu premio: ${prizeTitle(state)}`}
        </p>
      </div>
      {pending ? (
        <button type="button" className={buttonClass} onClick={launch.openWheel}>
          <RotateCw size={17} aria-hidden="true" />
          Girar mi ruleta de lanzamiento
        </button>
      ) : (
        <Link href={href("wallet")} className={buttonClass}>
          <Wallet size={17} aria-hidden="true" />
          Ver mi premio en la Wallet
        </Link>
      )}
    </section>
  );
}
