"use client";
import { LaunchMemberCard } from "../launch-member-card";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useReducedMotion } from "motion/react";
import { ChevronRight, CircleAlert, Clock3, RotateCw, Wallet } from "lucide-react";
import { ClubApiError, type SpinResult, type SpinSegment, type SpinState, type SpinWheel } from "@/lib/club-api";
import { useClub } from "../club-provider";
import { WheelIcon, expiryLabel, fmtPts, shortDate } from "../club-visuals";
import { Skeleton } from "../pieces";
import { SegmentGlyph, SpinProgress, Wheel, segmentTone, sortedSegments, useWheelSpin } from "../wheel";

type Phase = "idle" | "spinning" | "revealed" | "error";

/** Clave de idempotencia por intento de giro (se reusa al reintentar ese mismo intento). */
function newAttemptKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function buzz(pattern: number | number[]) {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(pattern);
  } catch {
    // Sin vibración no pasa nada: es un extra.
  }
}

const spinsLabel = (n: number) => (n === 1 ? "1 tirada" : `${n} tiradas`);

export function RuletaScreen() { return <><LaunchMemberCard /><ClubRuletaScreen /></>; }

function ClubRuletaScreen() {
  const { spins, spinsLoaded, href } = useClub();

  if (!spins?.wheel) {
    if (!spinsLoaded) {
      return (
        <div className="view view-ruleta" aria-busy="true">
          <Skeleton height={72} />
          <Skeleton height={340} />
        </div>
      );
    }
    return (
      <div className="view">
        <div className="v-head">
          <h1>Ruleta</h1>
        </div>
        <div className="empty">
          <WheelIcon aria-hidden="true" />
          <b>La ruleta no está disponible en este momento.</b>
          <span>Tus tiradas no vencen: te esperan para cuando vuelva.</span>
          <Link href={href()} className="link">
            Volver al inicio
            <ChevronRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  return <RuletaStage spins={spins} wheel={spins.wheel} />;
}

function RuletaStage({ spins, wheel }: { spins: SpinState; wheel: SpinWheel }) {
  const { card, member, demo, spin, buySpin, reload, reloadSpins, href } = useClub();
  const reduce = useReducedMotion();
  const segments = sortedSegments(wheel);
  const rotorRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<SVGSVGElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const attemptKey = useRef<string | null>(null);
  const busy = useRef(false);
  const wheelSpin = useWheelSpin({ count: segments.length, rotorRef, pointerRef });

  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<SpinResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [buying, setBuying] = useState(false);
  const [confirmBuy, setConfirmBuy] = useState(false);
  const [purchaseMessage, setPurchaseMessage] = useState("");
  const purchaseAttempt = useRef<{ key: string; wheelVersionId: string; pointsPerSpin: number } | null>(null);
  const [retryPurchase, setRetryPurchase] = useState(false);
  const storageKey = `club-spin-purchase:${demo ? "demo" : member?.id ?? "member"}`;
  const price = wheel.pointsPerSpin ?? 0;
  const canBuy = wheel.pointsPurchaseEnabled && price > 0;

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (!saved) return;
      const parsed = JSON.parse(saved) as { key?: unknown; wheelVersionId?: unknown; pointsPerSpin?: unknown };
      if (typeof parsed.key !== "string" || typeof parsed.wheelVersionId !== "string" || typeof parsed.pointsPerSpin !== "number") return;
      purchaseAttempt.current = { key: parsed.key, wheelVersionId: parsed.wheelVersionId, pointsPerSpin: parsed.pointsPerSpin };
      // Restore a pending user operation from this tab after navigation.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRetryPurchase(true);
    } catch { /* Unavailable or invalid tab storage does not block buying. */ }
  }, [storageKey]);

  async function handleBuy() {
    if (busy.current) return;
    busy.current = true;
    setBuying(true);
    setPurchaseMessage("");
    // Restore an uncertain request after navigation or refresh; never charge a retry twice.
    let attempt = purchaseAttempt.current;
    if (!attempt) {
      try {
        const saved = sessionStorage.getItem(storageKey);
        if (saved) {
          const parsed = JSON.parse(saved) as { key: string; wheelVersionId: string; pointsPerSpin: number } | null;
          if (parsed && typeof parsed.key === "string" && typeof parsed.wheelVersionId === "string" && Number.isInteger(parsed.pointsPerSpin)) attempt = parsed;
        }
      } catch { /* Storage can be unavailable in private browsing. */ }
    }
    attempt ??= { key: newAttemptKey(), wheelVersionId: wheel.versionId, pointsPerSpin: price };
    purchaseAttempt.current = attempt;
    try { sessionStorage.setItem(storageKey, JSON.stringify(attempt)); } catch { /* The mounted view still retains its key. */ }
    try {
      const result = await buySpin(attempt.key, { wheelVersionId: attempt.wheelVersionId, pointsPerSpin: attempt.pointsPerSpin });
      purchaseAttempt.current = null;
      try { sessionStorage.removeItem(storageKey); } catch { /* Optional persistence. */ }
      setConfirmBuy(false);
      setRetryPurchase(false);
      setPurchaseMessage(`Tirada comprada por ${fmtPts(result.pointsSpent)} puntos. Ya puedes girar.`);
      await reload().catch(() => undefined);
    } catch (error) {
      if (error instanceof ClubApiError && [400, 401, 403, 404, 409, 422].includes(error.status)) {
        purchaseAttempt.current = null;
        try { sessionStorage.removeItem(storageKey); } catch { /* Optional persistence. */ }
        setConfirmBuy(false);
        setRetryPurchase(false);
        setPurchaseMessage(error.message);
        await reload().catch(() => undefined);
      } else {
        setRetryPurchase(true);
        setPurchaseMessage("No pudimos confirmar la compra. Reintenta para consultar el mismo intento sin otro cobro.");
      }
    } finally {
      setBuying(false);
      busy.current = false;
    }
  }

  const available = spins.available;
  const winner = phase === "revealed" && result ? result.segmentId : null;

  useEffect(() => {
    if (phase === "revealed") resultRef.current?.focus();
  }, [phase]);

  async function handleSpin() {
    if (busy.current || available < 1) return;
    busy.current = true;
    const key = (attemptKey.current ??= newAttemptKey());
    buzz(8);
    setPhase("spinning");
    setResult(null);
    setMessage(null);
    setStatus("Girando la ruleta…");
    if (!reduce) wheelSpin.start();

    let r: SpinResult;
    try {
      r = await spin(key);
    } catch (error) {
      const conflict = error instanceof ClubApiError && error.status === 409 ? error : null;
      if (!reduce) await wheelSpin.neutral();
      if (conflict) {
        // No hubo tirada: la clave no se reusa y el estado real viene del backend.
        attemptKey.current = null;
        await reloadSpins();
        setMessage(
          conflict.code === "NO_ACTIVE_WHEEL"
            ? "La ruleta no está disponible en este momento."
            : "Ya no te quedan tiradas; quizá las usaste en otra pestaña.",
        );
        setPhase("idle");
      } else {
        setMessage("No pudimos completar la tirada; no se descontó. Intenta de nuevo.");
        setPhase("error");
      }
      setStatus("");
      busy.current = false;
      return;
    }

    attemptKey.current = null;
    const index = segments.findIndex((s) => s.id === r.segmentId);
    // Saldo, Wallet y progreso se refrescan mientras la rueda frena.
    const refreshed = reload();
    if (index < 0) {
      // Versión de ruleta nueva publicada entre medio: sin segmento que señalar.
      await Promise.all([reduce ? null : wheelSpin.neutral(), refreshed]);
    } else if (reduce) {
      await refreshed;
      wheelSpin.snap(index);
    } else {
      await Promise.all([wheelSpin.land(index), refreshed]);
    }
    buzz(r.prize.type === "voucher" ? [18, 70, 28] : 16);
    setResult(r);
    setStatus("");
    setPhase("revealed");
    busy.current = false;
  }

  const spinning = phase === "spinning";
  const canSpin = available > 0 && !spinning && !buying;
  const label = spinning ? "Girando…" : phase === "error" ? "Reintentar tirada" : phase === "revealed" ? "Girar otra vez" : "Girar";

  return (
    <div className="view view-ruleta">
      <div className="v-head">
        <h1>Ruleta</h1>
        <p>
          {available > 0
            ? `Tienes ${spinsLabel(available)}. Cada tirada es un premio seguro.`
            : `Cada ${spins.progress.required} compras mayores a $3 ganas una tirada.`}
        </p>
      </div>

      <div className="ruleta-earn">
        <section className="ruleta-progress" aria-labelledby="ru-progress-title">
          <h2 id="ru-progress-title">Cada {spins.progress.required} {spins.progress.required === 1 ? "compra" : "compras"}, una tirada gratis</h2>
          <p>Llevas <strong>{spins.progress.current} de {spins.progress.required} compras</strong> mayores a <strong>$3</strong> para tu próxima tirada.</p>
          <SpinProgress current={spins.progress.current} required={spins.progress.required} />
        </section>
        {(canBuy || retryPurchase || purchaseMessage) && (
          <section className="ruleta-buy" aria-labelledby="ru-buy-title" aria-busy={buying}>
            <h2 id="ru-buy-title">Compra tiradas con tus puntos</h2>
            {canBuy && <p className="ruleta-price"><strong>1 tirada = {fmtPts(price)} puntos</strong><span>Tu saldo: {fmtPts(card?.balance ?? 0)} puntos disponibles.</span></p>}
            {purchaseMessage && <p role="status">{purchaseMessage}</p>}
            {(canBuy || retryPurchase) && (confirmBuy || retryPurchase ? (
              <div className="ruleta-buy-actions">
                {!retryPurchase && <p>¿Usar {fmtPts(price)} puntos para comprar una tirada?</p>}
                <button type="button" className="btn btn-pop" disabled={buying || spinning} onClick={() => void handleBuy()}>
                  {buying ? "Procesando…" : retryPurchase ? "Reintentar compra" : `Confirmar compra · ${fmtPts(price)} pts`}
                </button>
                {!retryPurchase && <button type="button" className="btn btn-soft" disabled={buying} onClick={() => setConfirmBuy(false)}>Cancelar</button>}
              </div>
            ) : (
              <>
                <button type="button" className="btn ruleta-buy-btn" disabled={buying || spinning || (card?.balance ?? 0) < price} onClick={() => setConfirmBuy(true)}>
                  Comprar 1 tirada · {fmtPts(price)} pts
                </button>
                {(card?.balance ?? 0) < price && <p className="muted-sm">Te faltan {fmtPts(price - (card?.balance ?? 0))} puntos disponibles.</p>}
              </>
            ))}
          </section>
        )}
      </div>

      <div className="ruleta-stage">
        <div className={`wheel-wrap${reduce && phase === "revealed" ? " rm-swap" : ""}`}>
          <Wheel segments={segments} winnerId={winner} rotorRef={rotorRef} pointerRef={pointerRef} />
        </div>

        <p className="sr-only" role="status" aria-live="polite">
          {status}
        </p>

        {phase === "revealed" && result ? (
          <Prize result={result} segment={segments.find((s) => s.id === result.segmentId)} balance={card?.balance ?? null} headingRef={resultRef} />
        ) : null}

        {message ? (
          <p className="form-error ruleta-msg" role="alert">
            <CircleAlert aria-hidden="true" />
            {message}
          </p>
        ) : null}

        {available > 0 || spinning || phase === "error" ? (
          <button
            type="button"
            className="btn btn-pop spin-btn"
            onClick={() => void handleSpin()}
            aria-disabled={!canSpin || undefined}
            data-busy={spinning || undefined}
          >
            {phase === "revealed" || phase === "error" ? <RotateCw aria-hidden="true" /> : <WheelIcon aria-hidden="true" />}
            {label}
            {!spinning ? <span className="spin-count">{available}</span> : null}
          </button>
        ) : (
          <div className="tile spin-empty">
            <b>Sin tiradas por ahora</b>
            <p>{canBuy ? "Completa tus compras o usa tus puntos para volver a girar." : "Completa tus compras para ganar tu próxima tirada."}</p>
          </div>
        )}
      </div>

      <div className="ruleta-side">
        <section className="rc-sec" aria-labelledby="ru-prizes">
          <div className="sec-head">
            <h2 id="ru-prizes">Lo que puede salir</h2>
          </div>
          <ul className="seg-chips">
            {segments.map((s) => (
              <li key={s.id} className={winner === s.id ? "win" : undefined}>
                <span className={`sw ${segmentTone(s.color)}`}>
                  <SegmentGlyph icon={s.icon} />
                </span>
                {s.label}
              </li>
            ))}
          </ul>
          <p className="muted-sm">Los vouchers de la ruleta vencen a los 7 días y se usan en caja con tu tarjeta.</p>
        </section>

        {spins.recent.length ? (
          <section className="rc-sec" aria-labelledby="ru-recent">
            <div className="sec-head">
              <h2 id="ru-recent">Tus últimas tiradas</h2>
            </div>
            <div className="list">
              {spins.recent.slice(0, 5).map((r) => {
                const seg = segments.find((s) => s.id === r.segmentId);
                return (
                  <div className="row" key={r.id}>
                    <span className="ic">
                      <SegmentGlyph icon={seg?.icon} />
                    </span>
                    <span className="tx">
                      <b>{r.label}</b>
                      <small>{shortDate(r.createdAt)}</small>
                    </span>
                    <span className="end dim">{r.prizeType === "points" ? `+${r.pointsAwarded ?? 0} pts` : "Voucher"}</span>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}

        <Link href={href("wallet")} className="link">
          <Wallet aria-hidden="true" />
          Ir a tu Wallet
        </Link>
      </div>
    </div>
  );
}

function Prize({
  result,
  segment,
  balance,
  headingRef,
}: {
  result: SpinResult;
  segment: SpinSegment | undefined;
  balance: number | null;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const { href } = useClub();
  const voucher = result.voucher;

  if (result.prize.type === "points" || !voucher) {
    return (
      <div className="prize prize-pts">
        <span className={`prize-ic ${segment ? segmentTone(segment.color) : "seg-default"}`}>
          <SegmentGlyph icon={segment?.icon} />
        </span>
        <div>
          <h2 ref={headingRef} tabIndex={-1}>
            <span className="sr-only">Ganaste </span>
            {result.prize.points ? `+${fmtPts(result.prize.points)} pts` : result.prize.label}
          </h2>
          <p>{balance !== null ? `Ya están en tu saldo: ${fmtPts(balance)} pts.` : "Ya están en tu saldo."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="prize prize-vch ticket k-ruleta">
      <div className="t-main">
        <span className="t-chip">
          <WheelIcon aria-hidden="true" />
          Premio de la ruleta
        </span>
        <h2 ref={headingRef} tabIndex={-1}>
          <span className="sr-only">Ganaste: </span>
          {voucher.title}
        </h2>
        <p className="t-val">{voucher.kind === "product" ? "Producto gratis" : `Descuento de ${voucher.valueLabel}`}</p>
        <p className="t-exp">
          <Clock3 aria-hidden="true" />
          <span>{expiryLabel(voucher.expiresAt)}</span>
        </p>
        <Link href={href("wallet")} className="btn btn-soft btn-sm prize-cta">
          <Wallet aria-hidden="true" />
          Ver en tu Wallet
        </Link>
      </div>
    </div>
  );
}
