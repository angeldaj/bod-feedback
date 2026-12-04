"use client";

import React, { useRef, useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowUpRight,
  ChevronRight,
  ChevronDown,
  ScanLine,
  Rotate3d,
  Wallet,
  Gamepad2,
  Ticket,
  Grid2X2,
  Type,
  X,
  Volume2,
  Award,
} from "lucide-react";
import { useClub } from "@/components/mi-club/club-provider";
import { Skeleton } from "./pieces";
import { MembershipCard } from "@/components/mi-club/membership-card";
import {
  toFace,
  fmtPts,
  SKIN_NAME,
  expiryLabel,
} from "@/components/mi-club/club-visuals";
import { SocialCampaignsSection } from "@/components/mi-club/social-campaigns";
import { InstagramFeedSection } from "@/components/mi-club/instagram-feed";
import { Wheel, sortedSegments } from "@/components/mi-club/wheel";
import { BakingLoaf } from "@/components/mi-club/bakery-scene";
import { BentoArtwork } from "./essential-bento-art";
import Link from "next/link";
import { soundState, setSound, setVolume, cue } from "./essential-sound";

export function EssentialHome() {
  const club = useClub(),
    { card, member, activeVouchers, spins, href, openOverlay } = club,
    reduce = useReducedMotion();
  const [flipped, setFlipped] = useState(false),
    [news, setNews] = useState(false),
    [levelOpen, setLevelOpen] = useState(false);
  if (!card || !member)
    return (
      <div
        className="quiet-home"
        aria-busy="true"
        aria-label="Cargando tu club"
      >
        <div className="quiet-welcome">
          <Skeleton height={54} />
        </div>
        <Skeleton height={320} />
        <Skeleton height={300} />
      </div>
    );
  const next = card.nextTier,
    soonest = activeVouchers[0];
  return (
    <div className="quiet-home">
      <motion.div
        className="quiet-welcome quiet-welcome-alive"
        initial={reduce ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <div>
          <p>Qué bueno verte por aquí.</p>
          <h1>Hola, {member.firstName}.</h1>
        </div>
        <span className="quiet-house-mark" aria-hidden="true">
          <BakingLoaf className="quiet-loaf" />
        </span>
      </motion.div>
      <section className="quiet-membership" aria-label="Tu tarjeta de socio">
        <motion.div
          className="card-scene"
          initial={reduce ? false : { opacity: 0, y: 20, rotate: -1.5 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{
            duration: 0.55,
            delay: reduce ? 0 : 0.06,
            ease: [0.16, 1, 0.3, 1],
          }}
        >
          <MembershipCard
            data={toFace(card)}
            interactive
            flipped={flipped}
            onFlip={() => setFlipped((v) => !v)}
          />
        </motion.div>
        <div className="quiet-card-tools">
          <button
            className="quiet-text-button"
            onClick={() => setFlipped((v) => !v)}
            aria-pressed={flipped}
          >
            <Rotate3d size={14} />
            {flipped ? "Ver frente" : "Ver reverso"}
          </button>
          <button
            className="quiet-text-button"
            onClick={() => openOverlay({ type: "gallery" })}
          >
            Cambiar diseño
          </button>
        </div>
        <button
          className="btn btn-pop quiet-caja"
          onClick={() => openOverlay({ type: "caja" })}
        >
          <ScanLine size={18} />
          Mostrar en caja
        </button>
      </section>
      <div
        className="quiet-account quiet-bento"
        aria-label="Tus accesos del club"
      >
        <Link href={href("wallet")} className="quiet-wallet-link">
          <span className="quiet-row-icon">
            <Wallet size={21} />
          </span>
          <span>
            <b>Tu Wallet</b>
            <span>
              {activeVouchers.length
                ? `${activeVouchers.length} premios disponibles`
                : "Tus canjes y regalos, aquí."}
            </span>
            {soonest && (
              <small>
                {soonest.title} · {expiryLabel(soonest.expiresAt).toLowerCase()}
              </small>
            )}
          </span>
          <ChevronRight size={18} />
          <BentoArtwork kind="wallet" />
        </Link>
        <button
          className="quiet-level-tile"
          onClick={() => setLevelOpen(true)}
          aria-haspopup="dialog"
        >
          <span className="quiet-bento-top">
            <Award size={21} />
            <ArrowUpRight size={15} />
          </span>
          <b>Nivel {card.tier.name}</b>
          <small>
            {next
              ? `${fmtPts(next.pointsToGo)} pts para ${next.name}`
              : "Llegaste al nivel más alto"}
          </small>
          {next && (
            <span className="quiet-bento-track" aria-hidden="true">
              <i style={{ width: `${next.progressPct}%` }} />
            </span>
          )}
          <BentoArtwork kind="level" />
        </button>
        <Link href={href("minijuegos")} className="quiet-games-link">
          <span className="quiet-row-icon">
            <Gamepad2 size={21} />
          </span>
          <span>
            <b>
              Un momento
              <br />
              para jugar
            </b>
            <small>
              {spins?.available
                ? `Tienes ${spins.available} ${spins.available === 1 ? "tirada disponible" : "tiradas disponibles"}`
                : "Ruleta, Palabra, Bodingo y Raspadito"}
            </small>
          </span>
          <ArrowUpRight size={18} />
          <BentoArtwork kind="games" />
        </Link>
      </div>
      <details
        className="quiet-news"
        onToggle={(e) => setNews(e.currentTarget.open)}
      >
        <summary>
          <span>
            <b>Campañas de la casa</b>
            <small>Participa y suma puntos</small>
          </span>
          <ChevronDown size={17} />
        </summary>
        {news && (
          <div className="quiet-news-content">
            <SocialCampaignsSection />
          </div>
        )}
      </details>
      <div className="quiet-instagram">
        <InstagramFeedSection />
        <p className="quiet-swipe-hint">
          Desliza para ver más publicaciones <ChevronRight size={12} />
        </p>
      </div>
      {levelOpen && <EssentialLevel onClose={() => setLevelOpen(false)} />}
    </div>
  );
}

function EssentialLevel({ onClose }: { onClose: () => void }) {
  const { card } = useClub(),
    ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    el?.addEventListener("close", onClose);
    return () => el?.removeEventListener("close", onClose);
  }, [onClose]);
  if (!card) return null;
  const next = card.nextTier;
  return (
    <dialog
      ref={ref}
      className="studio-dialog quiet-level-sheet"
      aria-labelledby="quiet-level-title"
    >
      <div className="studio-dialog-head">
        <h2 id="quiet-level-title">Nivel {card.tier.name}</h2>
        <button aria-label="Cerrar nivel" onClick={() => ref.current?.close()}>
          <X />
        </button>
      </div>
      <p>
        {fmtPts(card.lifetime)} puntos acumulados · Socio desde{" "}
        {card.memberSince}.
      </p>
      {next ? (
        <>
          <div className="quiet-level-sheet-next">
            <b>{fmtPts(next.pointsToGo)} pts</b>
            <span>para llegar a {next.name}</span>
          </div>
          <div
            className="quiet-level-track"
            role="progressbar"
            aria-label={`Progreso hacia ${next.name}`}
            aria-valuenow={next.progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <i style={{ width: `${next.progressPct}%` }} />
          </div>
          <div className="quiet-level-details">
            <b>Al llegar a {next.name}</b>
            <ul>
              <li>Piel {SKIN_NAME[next.skin]}</li>
              {next.unlocksDesign && <li>Diseño {next.unlocksDesign}</li>}
              {next.perk && <li>{next.perk}</li>}
            </ul>
          </div>
        </>
      ) : (
        <p>Estás en el nivel más alto del club.</p>
      )}
    </dialog>
  );
}

export function EssentialGames() {
  const { spins, href } = useClub();
  return (
    <div className="quiet-game-room">
      <header>
        <h1>Un momento para jugar.</h1>
        <p>Elige uno. Tus premios se guardan en Wallet.</p>
      </header>
      <div className="quiet-game-list">
        <Link href={href("ruleta")} className="quiet-game">
          <span className="quiet-game-art">
            {spins?.wheel ? (
              <Wheel segments={sortedSegments(spins.wheel)} mini />
            ) : (
              <Gamepad2 />
            )}
          </span>
          <span>
            <h2>Ruleta</h2>
            <p>
              {spins?.available
                ? `${spins.available} ${spins.available === 1 ? "tirada disponible" : "tiradas disponibles"}`
                : "Consulta tus próximas tiradas"}
            </p>
          </span>
          <ArrowUpRight size={20} />
        </Link>
        {[
          ["palabra", "Palabra", "Cinco letras. Seis intentos.", Type],
          [
            "bodingo",
            "Bodingo",
            "La tómbola, tu cartón y toda la mesa.",
            Grid2X2,
          ],
          [
            "raspadito",
            "Raspadito",
            "Activa tu ticket y descubre tu premio.",
            Ticket,
          ],
        ].map(([route, title, copy, Icon]) => {
          const Glyph = Icon as typeof Type;
          return (
            <Link
              href={href(route as string)}
              className="quiet-game"
              key={route as string}
            >
              <span className="quiet-game-art">
                <Glyph size={28} />
              </span>
              <span>
                <h2>{title as string}</h2>
                <p>{copy as string}</p>
              </span>
              <ArrowUpRight size={20} />
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function EssentialPreferences({
  onClose,
  onChange,
  paused,
  onPause,
}: {
  onClose: () => void;
  onChange: () => void;
  paused: boolean;
  onPause: () => void;
}) {
  const club = useClub(),
    ref = useRef<HTMLDialogElement>(null),
    [sound, updateSound] = useState(soundState());
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    el?.addEventListener("close", onClose);
    return () => el?.removeEventListener("close", onClose);
  }, [onClose]);
  return (
    <dialog ref={ref} className="studio-dialog quiet-preferences">
      <div className="studio-dialog-head">
        <h2>Preferencias</h2>
        <button
          onClick={() => ref.current?.close()}
          aria-label="Cerrar preferencias"
        >
          <X />
        </button>
      </div>
      <label className="quiet-setting">
        <span>
          <b>Modo oscuro</b>
          <small>Elige cómo ver tu club.</small>
        </span>
        <input
          type="checkbox"
          checked={club.theme === "night"}
          onChange={club.toggleTheme}
        />
      </label>
      <label className="quiet-setting">
        <span>
          <b>Sonidos</b>
          <small>Juegos, premios y pequeños gestos.</small>
        </span>
        <input
          type="checkbox"
          checked={sound.enabled}
          onChange={(e) => {
            setSound(e.target.checked);
            updateSound(soundState());
            onChange();
          }}
        />
      </label>
      {sound.enabled && (
        <div className="quiet-audio">
          <label className="studio-volume">
            Volumen
            <input
              type="range"
              min="0"
              max=".7"
              step=".01"
              value={sound.volume}
              onChange={(e) => {
                setVolume(Number(e.target.value));
                updateSound(soundState());
              }}
            />
          </label>
          <button className="quiet-text-button" onClick={() => cue("success")}>
            <Volume2 size={16} />
            Probar sonido
          </button>
        </div>
      )}
      <label className="quiet-setting">
        <span>
          <b>Ambiente animado</b>
          <small>Una luz suave en el fondo.</small>
        </span>
        <input type="checkbox" checked={!paused} onChange={onPause} />
      </label>
      <Link
        className="quiet-text-button quiet-coverage"
        href={club.href("perfil")}
        onClick={() => ref.current?.close()}
      >
        Ver mi perfil <ArrowUpRight size={15} />
      </Link>
    </dialog>
  );
}
