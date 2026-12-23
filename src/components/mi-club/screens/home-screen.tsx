"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ChevronRight, Gift, Layers, Rotate3d, ScanLine, Sparkles } from "lucide-react";
import type { ClubCard } from "@/lib/club-api";
import { useClub } from "../club-provider";
import { MembershipCard } from "../membership-card";
import { SKIN_NAME, fmtPts, toFace } from "../club-visuals";
import { Skeleton, WalletPocket } from "../pieces";
import { Pixel } from "../pixel-sprites";
import { BakingLoaf } from "../bakery-scene";
import { HelloCrew, introPending, markIntroSeen } from "../crew";
import { SpinProgress, Wheel, sortedSegments } from "../wheel";
import { SocialCampaignsSection } from "../social-campaigns";
import { InstagramFeedSection } from "../instagram-feed";
import { RaspaditoTile } from "./raspadito-screen";
import { BodingoTile } from "./bodingo-screen";
import { PalabraTile } from "./palabra-screen";

function TierProgress({ card }: { card: ClubCard }) {
  const next = card.nextTier;
  if (!next) {
    return (
      <div className="tile tier-prog">
        <div className="tp-row">
          <h3>Estás en el nivel más alto</h3>
          <div className="num">
            {fmtPts(card.lifetime)}
            <small>pts acumulados</small>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="tile tier-prog">
      <div className="tp-row">
        <h3>Camino a {next.name}</h3>
        <div className="num">
          {fmtPts(next.pointsToGo)}
          <small>pts para llegar</small>
        </div>
      </div>
      <div className="track" role="progressbar" aria-label={`Progreso hacia ${next.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={next.progressPct}>
        <motion.span initial={{ width: 0 }} animate={{ width: `${next.progressPct}%` }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
      </div>
      <div className="tp-next">
        <span className="pill">
          <Sparkles aria-hidden="true" />
          Piel {SKIN_NAME[next.skin]}
        </span>
        {next.unlocksDesign ? (
          <span className="pill">
            <Layers aria-hidden="true" />
            Diseño {next.unlocksDesign}
          </span>
        ) : null}
        {next.perk ? (
          <span className="pill coral">
            <Gift aria-hidden="true" />
            {next.perk}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/** Tarjeta de la ruleta: progreso hacia la próxima tirada y acceso a girar. Sin ruleta activa no se muestra. */
export function SpinTile() {
  const { spins, href } = useClub();
  if (!spins?.wheel) return null;
  const { available, progress } = spins;
  return (
    <div className="tile spin-tile">
      <Wheel segments={sortedSegments(spins.wheel)} mini />
      <div className="st-body">
        <div className="st-top">
          <h3>Ruleta</h3>
          {available > 0 ? (
            <span className="st-badge">{available === 1 ? "1 tirada" : `${available} tiradas`}</span>
          ) : null}
        </div>
        <SpinProgress current={progress.current} required={progress.required} />
      </div>
      {available > 0 ? (
        <Link href={href("ruleta")} className="btn btn-pop btn-sm st-cta">
          Girar
        </Link>
      ) : (
        <Link href={href("ruleta")} className="link st-cta" aria-label="Ver la ruleta">
          Ver
          <ChevronRight aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

export function HomeScreen() {
  const { card, member, loading, activeVouchers, openOverlay, href } = useClub();
  const [flipped, setFlipped] = useState(false);
  // Bienvenida animada: una vez por sesión. step 1 = título, 2 = el resto del saludo.
  const [intro] = useState(introPending);
  const [step, setStep] = useState(intro ? 0 : 2);
  useEffect(() => {
    if (intro) markIntroSeen();
  }, [intro]);
  const reveal = (n: number) => `crew-reveal${step >= n ? " on" : ""}`;

  if (loading || !card || !member) {
    return (
      <div className="view view-home" aria-busy="true">
        <Skeleton height={96} />
        <div className="card-hero">
          <Skeleton height={260} className="card-scene" />
        </div>
        <div className="home-side">
          <Skeleton height={150} />
          <Skeleton height={260} />
        </div>
      </div>
    );
  }

  return (
    <div className="view view-home">
      <div className="hello">
        <div className="hello-copy">
          <h1 className={reveal(1)}>
            Pasa adelante, <em>{member.firstName}</em>.
            <BakingLoaf className="hello-oven" />
          </h1>
          <p className={`hello-aside ${reveal(2)}`}>Tu pan ya está saliendo del horno.</p>
          <p className={reveal(2)}>
            Nivel <b>{card.tier.name}</b>, en el club desde {card.memberSince}. Tienes <b className="tab-nums">{fmtPts(card.balance)}</b> pts para canjear.
          </p>
        </div>
        <HelloCrew className="hello-kitchen" name={member.firstName} play={intro} onStep={(n) => setStep((s) => Math.max(s, n))} />
      </div>

      <div className="card-hero">
        <div className="card-scene">
          <MembershipCard data={toFace(card)} interactive flipped={flipped} onFlip={() => setFlipped((f) => !f)} />
        </div>
        <button type="button" className="flip-btn" onClick={() => setFlipped((f) => !f)} aria-pressed={flipped}>
          <Rotate3d aria-hidden="true" />
          {flipped ? "Ver frente" : "Ver reverso"}
        </button>
        <div className="hero-actions">
          <button type="button" className="btn btn-pop" onClick={() => openOverlay({ type: "caja" })}>
            <ScanLine aria-hidden="true" />
            Mostrar en caja
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => openOverlay({ type: "gallery" })}>
            <Layers aria-hidden="true" />
            Diseño
          </button>
        </div>
        <SocialCampaignsSection />
      </div>

      <div className="home-side">
        <Link href={href("pedidos")} className="tile ped-teaser px-live">
          <Pixel sprite="moto" scale={3} fps={0.2} />
          <span className="pt-body">
            <b>Mis pedidos</b>
            <small>Revisa el estado de tu pago y de la entrega.</small>
          </span>
          <ChevronRight size={18} aria-hidden="true" />
        </Link>
        <TierProgress card={card} />
        <Link href={`${href("perfil")}#invita-y-gana`} className="tile invite-teaser">
          <span className="it-ic" aria-hidden="true">
            <Gift />
          </span>
          <span className="it-body">
            <span className="it-top">
              <b>Invita y gana</b>
              <span className="it-badge">+30 pts</span>
            </span>
            <small>Comparte tu enlace y suma puntos por cada amigo.</small>
          </span>
          <ChevronRight className="it-chev" size={18} aria-hidden="true" />
        </Link>
        <SpinTile />
        <BodingoTile />
        <PalabraTile />
        <RaspaditoTile />
        <div className="sec-head">
          <h2>Tu Wallet</h2>
          <Link href={href("wallet")} className="link">
            Ver todo
            <ChevronRight aria-hidden="true" />
          </Link>
        </div>
        <WalletPocket vouchers={activeVouchers} compact />
      </div>

      <InstagramFeedSection />
    </div>
  );
}
