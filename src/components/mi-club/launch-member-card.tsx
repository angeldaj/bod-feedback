"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useReducedMotion } from "motion/react";
import { Gift, RotateCw } from "lucide-react";
import { useMember } from "@/lib/member-session";
import { request, type Voucher, type SpinSegment } from "@/lib/club-api";
import { useClub } from "./club-provider";
import { Wheel, useWheelSpin } from "./wheel";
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
export function LaunchMemberCard({ compact = false }: { compact?: boolean }) {
  const { member, authedRequest } = useMember();
  const { href, reload, demo } = useClub();
  const [state, setState] = useState<LaunchState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const attempt = useRef<string | null>(null);
  const rotorRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<SVGSVGElement>(null);
  const reduce = useReducedMotion();
  const animation = useWheelSpin({
    count: state?.prizes.length || 5,
    rotorRef,
    pointerRef,
  });
  useEffect(() => {
    if (!member || demo) return;
    let cancelled = false;
    void authedRequest((token) =>
      request<LaunchState>("/loyalty/me/launch-campaign", token),
    )
      .then((result) => {
        if (!cancelled) {
          setState(result);
          setError(null);
        }
      })
      .catch((error) => {
        if (!cancelled)
          setError(
            error instanceof Error
              ? error.message
              : "No pudimos cargar tu premio.",
          );
      });
    return () => {
      cancelled = true;
    };
  }, [member, authedRequest, demo]);
  async function spin() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    attempt.current ??= crypto.randomUUID();
    try {
      if (!reduce) animation.start();
      const result = await authedRequest((token) =>
        request<LaunchState>("/loyalty/me/launch-campaign/spin", token, {
          method: "POST",
          headers: { "Idempotency-Key": attempt.current! },
        }),
      );
      const index = result.prizes.findIndex(
        (p) => p.templateId === result.winningTemplateId,
      );
      if (index >= 0) {
        if (reduce) animation.snap(index);
        else await animation.land(index);
      } else animation.snap(0);
      setState(result);
      void reload();
    } catch (error) {
      animation.snap(0);
      setError(
        error instanceof Error
          ? error.message
          : "No pudimos completar el giro. Reintenta.",
      );
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  if (demo || !state?.entry) return null;
  const entry = state.entry;
  const pending = entry.spinStatus === "pending";
  const segments: SpinSegment[] = state.prizes.map((p, i) => ({
    id: p.templateId,
    label: p.label,
    prizeType: "voucher",
    color: ["crema", "mostaza", "trigo", "frambuesa", "oro"][i],
    icon: ["croissant", "coffee", "cake", "juice", "star"][i],
    order: i + 1,
  }));
  return (
    <section
      className="tile"
      aria-label="Tu premio de lanzamiento"
      style={{ padding: "1.25rem", marginBlock: "1rem" }}
    >
      <div className="v-head">
        <span className="pill">
          <Gift size={16} aria-hidden />
          Puesto #{String(entry.position).padStart(2, "0")} de 100
        </span>
        <h2 style={{ marginBlock: ".75rem .25rem" }}>{state.title}</h2>
        <p>
          {pending
            ? "Ganaste una tirada exclusiva: cinco productos gratis, 20 % de probabilidad cada uno."
            : `Tu premio: ${state.voucher?.title ?? entry.prizeLabel}`}
        </p>
      </div>
      {compact ? (
        <Link
          href={href(pending ? "ruleta" : "wallet")}
          className="btn btn-pop btn-sm"
        >
          {pending
            ? "Girar mi ruleta de lanzamiento"
            : "Ver mi premio en la Wallet"}
        </Link>
      ) : pending ? (
        <>
          <div className="ruleta-stage">
            <div className="wheel-wrap">
              <Wheel
                segments={segments}
                rotorRef={rotorRef}
                pointerRef={pointerRef}
              />
            </div>
            <button
              type="button"
              className="btn btn-pop"
              disabled={busy}
              onClick={() => void spin()}
            >
              <RotateCw size={18} aria-hidden />
              {busy ? "Girando…" : "Girar mi premio de lanzamiento"}
            </button>
          </div>
        </>
      ) : (
        <>
          <p role="status">
            Tu premio ya está guardado. Muéstralo en caja para canjearlo.
          </p>
          <Link href={href("wallet")} className="btn btn-pop btn-sm">
            Ver en mi Wallet
          </Link>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
