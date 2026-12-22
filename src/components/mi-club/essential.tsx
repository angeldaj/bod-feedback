"use client";
import { LaunchMemberCard } from "./launch-member-card";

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
import Image from "next/image";

import { BentoArtwork } from "./essential-bento-art";
import Link from "next/link";
import { soundState, setSound, setVolume, cue } from "./essential-sound";
import { PanDeJamonLaunch } from "./pan-de-jamon-launch";

const MotionLink = motion.create(Link);
function entrance(reduce: boolean | null, delay = 0) {
  return {
    initial: false as const,
    whileInView: reduce
      ? { opacity: 1, y: 0, rotate: 0 }
      : { opacity: [0.7, 1], y: [24, 0], rotate: [0.5, 0] },
    viewport: { once: true, amount: 0.12 },
    transition: {
      duration: reduce ? 0 : 0.7,
      delay: reduce ? 0 : delay,
      ease: [0.16, 1, 0.3, 1] as const,
    },
  };
}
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
        className="quiet-home ham-launch-home"
        aria-busy="true"
        aria-label="Cargando tu club"
      >
        <Skeleton height={54} className="ham-full-width" />
        <Skeleton height={490} className="ham-full-width" />
        <Skeleton height={340} className="ham-full-width" />
      </div>
    );
  const next = card.nextTier,
    soonest = activeVouchers[0];
  return (
    <div className="quiet-home ham-launch-home">
      <motion.div
        className="ham-welcome"
        initial={reduce ? false : { y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <div>
          <p>Hola, {member.firstName}.</p>
          <span>{fmtPts(card.balance)} puntos disponibles</span>
        </div>
        <button
          type="button"
          className="ham-cash-button"
          onClick={() => openOverlay({ type: "caja" })}
        >
          <ScanLine size={18} aria-hidden="true" />
          Mostrar en caja
        </button>
      </motion.div>
      <LaunchMemberCard compact />
      <PanDeJamonLaunch />
      <div className="ham-account-heading">
        <h2>Tu tarjeta y tus premios</h2>
      </div>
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
      </section>
      <div
        className="quiet-account quiet-bento"
        aria-label="Tus accesos del club"
      >
        <MotionLink
          {...entrance(reduce)}
          href={href("wallet")}
          className="quiet-wallet-link"
        >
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
        </MotionLink>
        <motion.button
          {...entrance(reduce, 0.1)}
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
        </motion.button>
        <MotionLink
          {...entrance(reduce, 0.18)}
          href={href("minijuegos")}
          className="quiet-games-link"
        >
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
                : "Raspadito, Ruleta, Palabra y Bodingo"}
            </small>
          </span>
          <ArrowUpRight size={18} />
          <BentoArtwork kind="games" />
        </MotionLink>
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
  const reduce = useReducedMotion();
  const games = [
    {
      route: "raspadito",
      title: "Raspadito",
      copy: "Activa tu ticket navideño y descubre tu premio.",
      photo: "raspadito-ticket",
      alt: "Ticket navideño del Raspadito de La Bodega",
    },
    {
      route: "ruleta",
      title: "Ruleta",
      copy: spins?.available
        ? `${spins.available} ${spins.available === 1 ? "tirada disponible" : "tiradas disponibles"}`
        : "Consulta tus próximas tiradas.",
      photo: "ruleta-game",
      alt: "Ruleta artesanal de madera y latón de Bodega Club",
    },
    {
      route: "palabra",
      title: "Palabra del día",
      copy: "Cinco letras. Seis intentos. Un reto cada día.",
      photo: "palabra-game",
      alt: "Fichas de madera y cerámica formando la palabra HORNO",
    },
    {
      route: "bodingo",
      title: "Bodingo",
      copy: "La tómbola, tu cartón y toda la mesa.",
      photo: "bodingo-game",
      alt: "Tómbola de latón, bolillas numeradas y cartón de Bodingo",
    },
  ];
  return (
    <div className="quiet-game-room">
      <header>
        <h1>La suerte se sienta a tu mesa.</h1>
        <p>Juega, suma y disfruta. Tus premios van a Wallet.</p>
      </header>
      <div className="quiet-game-list">
        {games.map((game, i) => (
          <motion.div
            key={game.route}
            {...entrance(reduce, i * 0.08)}
            style={{ display: "contents" }}
          >
            <Link href={href(game.route)} className="quiet-game">
              <span className="quiet-game-art">
                <Image
                  src={`/club/essential/${game.photo}.webp`}
                  alt={game.alt}
                  width={700}
                  height={420}
                  sizes="(max-width: 550px) 100vw, 50vw"
                  className="club-game-photo"
                />
              </span>
              <span>
                <h2>{game.title}</h2>
                <p>{game.copy}</p>
              </span>
              <ArrowUpRight size={20} aria-hidden="true" />
            </Link>
          </motion.div>
        ))}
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
          <small>Luces cálidas en movimiento.</small>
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
