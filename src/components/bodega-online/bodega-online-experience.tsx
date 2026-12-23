"use client";

import { useRef, useState, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import {
  MotionConfig,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react";
import {
  ArrowUpRight,
  Flame,
  MessageCircle,
  Music2,
  Sparkles,
} from "lucide-react";
import { BrandLogo } from "@/components/satisfaccion/brand-logo";
import styles from "./bodega-online.module.css";

const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

function InstagramIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r=".95" fill="currentColor" stroke="none" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14 21v-8h3l.6-4H14V7c0-1.2.6-2 2-2h2V1.5L15 1c-3.1 0-5 2-5 5v3H7v4h3v8" />
    </svg>
  );
}

const SOCIAL_NETWORKS = [
  {
    name: "Instagram",
    handle: "@panaderialabodega",
    detail: "Antojo en tu feed",
    href: "https://www.instagram.com/panaderialabodega/",
    Icon: InstagramIcon,
  },
  {
    name: "Facebook",
    handle: "La Bodega II",
    detail: "Novedades de la casa",
    href: "https://www.facebook.com/p/Panaderia-la-bodega-II-61569836213613/?locale=es_LA",
    Icon: FacebookIcon,
  },
  {
    name: "TikTok",
    handle: "@panaderialabodega",
    detail: "Detrás del horno",
    href: "https://www.tiktok.com/@panaderialabodega",
    Icon: Music2,
  },
] as const;

const AMBIENT_MOTES = [
  { left: "14%", top: "78%", size: 3, duration: 9.5, delay: 0 },
  { left: "28%", top: "64%", size: 2.5, duration: 11.2, delay: 1.8 },
  { left: "44%", top: "82%", size: 3.5, duration: 10.4, delay: 0.7 },
  { left: "63%", top: "74%", size: 2.5, duration: 12.1, delay: 2.4 },
  { left: "78%", top: "86%", size: 3, duration: 9.8, delay: 1.1 },
  { left: "89%", top: "68%", size: 2, duration: 11.6, delay: 3.1 },
] as const;

type MagneticCardProps = {
  children: ReactNode;
  className?: string;
  glareColor?: string;
  delay?: number;
};

function MagneticCard({
  children,
  className,
  glareColor = "rgba(245, 211, 142, 0.2)",
  delay = 0.2,
}: MagneticCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const rawX = useMotionValue(0.5);
  const rawY = useMotionValue(0.5);
  const [hovered, setHovered] = useState(false);

  const springX = useSpring(rawX, { stiffness: 220, damping: 24 });
  const springY = useSpring(rawY, { stiffness: 220, damping: 24 });

  const rotateX = useTransform(springY, [0, 1], [3.2, -3.2]);
  const rotateY = useTransform(springX, [0, 1], [-3.2, 3.2]);
  const glareX = useTransform(springX, [0, 1], [0, 100]);
  const glareY = useTransform(springY, [0, 1], [0, 100]);
  const glareBg = useMotionTemplate`radial-gradient(360px circle at ${glareX}% ${glareY}%, ${glareColor}, transparent 68%)`;

  function handleMove(event: MouseEvent<HTMLDivElement>) {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    rawX.set((event.clientX - rect.left) / rect.width);
    rawY.set((event.clientY - rect.top) / rect.height);
  }

  function handleLeave() {
    setHovered(false);
    rawX.set(0.5);
    rawY.set(0.5);
  }

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0, y: 24, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.72, delay, ease: EDITORIAL_EASE }}
      style={{
        rotateX,
        rotateY,
        transformPerspective: 1100,
        transformStyle: "preserve-3d",
      }}
      onMouseMove={handleMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={handleLeave}
    >
      {children}
      <motion.span
        aria-hidden="true"
        className={styles.cardGlare}
        style={{ background: glareBg }}
        animate={{ opacity: hovered ? 1 : 0 }}
        transition={{ duration: 0.28 }}
      />
    </motion.div>
  );
}

function EditorialAstrolabe() {
  return (
    <div className={styles.astrolabeWrap} aria-hidden="true">
      <div className={styles.astrolabeCore}>
        {/* Outer rotating precision ring */}
        <motion.svg
          viewBox="0 0 220 220"
          className={styles.astrolabeSvg}
          animate={{ rotate: 360 }}
          transition={{ duration: 54, repeat: Infinity, ease: "linear" }}
        >
          <circle
            cx="110"
            cy="110"
            r="102"
            fill="none"
            stroke="rgba(227, 181, 88, 0.28)"
            strokeWidth="0.9"
            strokeDasharray="3 7"
          />
          <circle
            cx="110"
            cy="110"
            r="84"
            fill="none"
            stroke="rgba(227, 181, 88, 0.42)"
            strokeWidth="0.8"
          />
          <ellipse
            cx="110"
            cy="110"
            rx="102"
            ry="38"
            fill="none"
            stroke="rgba(232, 90, 52, 0.48)"
            strokeWidth="1"
            transform="rotate(-24 110 110)"
          />
          <circle cx="195" cy="70" r="3.5" fill="#e85a34" />
          <circle cx="28" cy="148" r="2.5" fill="#f5d38e" />
        </motion.svg>

        {/* Inner counter-rotating meridian ring */}
        <motion.svg
          viewBox="0 0 220 220"
          className={styles.astrolabeInnerSvg}
          animate={{ rotate: -360 }}
          transition={{ duration: 36, repeat: Infinity, ease: "linear" }}
        >
          <ellipse
            cx="110"
            cy="110"
            rx="70"
            ry="24"
            fill="none"
            stroke="rgba(247, 240, 226, 0.24)"
            strokeWidth="0.8"
            transform="rotate(34 110 110)"
          />
          <circle
            cx="110"
            cy="110"
            r="52"
            fill="none"
            stroke="rgba(227, 181, 88, 0.22)"
            strokeWidth="0.7"
            strokeDasharray="1.5 5"
          />
        </motion.svg>

        {/* Center warm emblem */}
        <motion.div
          className={styles.astrolabeStar}
          animate={{ scale: [1, 1.08, 1], opacity: [0.85, 1, 0.85] }}
          transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
        >
          ✳
        </motion.div>
      </div>

      {/* Floating artisan wax/gold stamp */}
      <motion.div
        className={styles.sticker}
        animate={{ y: [0, -6, 0], rotate: [-7, -4.5, -7] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
      >
        <span>Hecho para</span>
        <em>compartir.</em>
      </motion.div>
    </div>
  );
}

export function BodegaOnlineExperience() {
  const stageRef = useRef<HTMLElement>(null);
  const pointerX = useMotionValue(50);
  const pointerY = useMotionValue(35);

  const smoothX = useSpring(pointerX, { stiffness: 75, damping: 28 });
  const smoothY = useSpring(pointerY, { stiffness: 75, damping: 28 });
  const spotlightBg = useMotionTemplate`radial-gradient(640px circle at ${smoothX}% ${smoothY}%, rgba(227, 181, 88, 0.13), rgba(232, 90, 52, 0.05) 38%, transparent 72%)`;

  function handlePointerMove(event: MouseEvent<HTMLElement>) {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    pointerX.set(((event.clientX - rect.left) / rect.width) * 100);
    pointerY.set(((event.clientY - rect.top) / rect.height) * 100);
  }

  return (
    <MotionConfig reducedMotion="user">
      <main
        ref={stageRef}
        className={styles.world}
        onMouseMove={handlePointerMove}
      >
        {/* Continuous ambient atmosphere layers */}
        <div className={styles.ambientLayer} aria-hidden="true">
          <motion.div
            className={styles.orbGold}
            animate={{
              x: [0, 34, -18, 0],
              y: [0, -24, 16, 0],
              scale: [1, 1.09, 0.96, 1],
            }}
            transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className={styles.orbEmber}
            animate={{
              x: [0, -28, 22, 0],
              y: [0, 22, -18, 0],
              scale: [1, 1.12, 0.94, 1],
            }}
            transition={{ duration: 19, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className={styles.pointerSpotlight}
            style={{ background: spotlightBg }}
          />
          <div className={styles.grainOverlay} />
          {AMBIENT_MOTES.map((mote, index) => (
            <motion.span
              key={index}
              className={styles.mote}
              style={{
                left: mote.left,
                top: mote.top,
                width: mote.size,
                height: mote.size,
              }}
              animate={{
                y: [0, -90, -160],
                opacity: [0, 0.65, 0],
                scale: [0.7, 1.15, 0.5],
              }}
              transition={{
                duration: mote.duration,
                delay: mote.delay,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            />
          ))}
        </div>

        <div className={styles.container}>
          {/* Compact editorial masthead */}
          <motion.header
            className={styles.header}
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EDITORIAL_EASE }}
          >
            <Link
              href="/"
              aria-label="La Bodega, inicio"
              className={styles.brandLink}
            >
              <span className={styles.logoFrame}>
                <BrandLogo width={46} />
              </span>
              <span className={styles.brandMeta}>
                <strong>LA BODEGA</strong>
                <span>Restaurante · Panadería</span>
              </span>
            </Link>

            <div className={styles.headerRight}>
              <span className={styles.seasonTag}>
                <Flame size={13} aria-hidden="true" /> Temporada de Pan de Jamón
              </span>
              <span className={styles.locationTag}>
                Puerto Ordaz, VE
                <span className={styles.liveDotWrap} aria-hidden="true">
                  <motion.span
                    className={styles.livePulse}
                    animate={{ scale: [1, 2.3], opacity: [0.75, 0] }}
                    transition={{
                      duration: 2.1,
                      repeat: Infinity,
                      ease: "easeOut",
                    }}
                  />
                  <span className={styles.liveDot} />
                </span>
              </span>
            </div>
          </motion.header>

          {/* Single-viewport asymmetric stage */}
          <div className={styles.stage}>
            {/* LEFT COLUMN: Editorial identity + continuous astrolabe */}
            <section
              className={styles.hero}
              aria-labelledby="bodega-online-title"
            >
              <div className={styles.heroTop}>
                <motion.p
                  className={styles.eyebrow}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.6, delay: 0.08, ease: EDITORIAL_EASE }}
                >
                  <motion.span
                    className={styles.eyebrowLine}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.65, delay: 0.12, ease: EDITORIAL_EASE }}
                  />
                  Bienvenido a tu Bodega Online
                </motion.p>

                <h1
                  id="bodega-online-title"
                  aria-label="Bodega Online"
                  className={styles.title}
                >
                  <span className={styles.titleMask}>
                    <motion.span
                      className={styles.titleLine}
                      initial={{ y: "108%" }}
                      animate={{ y: "0%" }}
                      transition={{ duration: 0.78, delay: 0.12, ease: EDITORIAL_EASE }}
                    >
                      BODEGA
                    </motion.span>
                  </span>
                  <span className={styles.titleMask}>
                    <motion.span
                      className={styles.titleLine}
                      initial={{ y: "108%" }}
                      animate={{ y: "0%" }}
                      transition={{ duration: 0.78, delay: 0.21, ease: EDITORIAL_EASE }}
                    >
                      ONLINE<span className={styles.titleDot}>.</span>
                    </motion.span>
                  </span>
                </h1>

                <motion.p
                  className={styles.intro}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.65, delay: 0.3, ease: EDITORIAL_EASE }}
                >
                  Todo lo bueno de La Bodega.
                  <br />
                  <em>Mucho más cerca de ti.</em>
                </motion.p>
              </div>

              <motion.div
                className={styles.heroCenterpiece}
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.85, delay: 0.34, ease: EDITORIAL_EASE }}
              >
                <EditorialAstrolabe />
                <p className={styles.artCaption}>
                  Buen pan · Buena mesa · Buena compañía
                </p>
              </motion.div>

              <motion.div
                className={styles.heroIndex}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.45 }}
              >
                <span>Tu Bodega, a un toque</span>
                <span className={styles.indexRule} aria-hidden="true" />
                <span className={styles.indexCount}>01 — 06</span>
              </motion.div>
            </section>

            {/* RIGHT COLUMN: Destination Mosaic (Pan de Jamón + Club + Quejas + Socials) */}
            <section
              className={styles.mosaic}
              aria-label="Destinos de Bodega Online"
            >
              {/* 01 · HERO FEATURED: PAN DE JAMÓN */}
              <MagneticCard
                className={styles.panCardWrap}
                glareColor="rgba(245, 211, 142, 0.22)"
                delay={0.18}
              >
                <Link href="/pan-de-jamon" className={styles.panCard}>
                  {/* Continuous Ken Burns photo backdrop */}
                  <motion.div
                    className={styles.panPhotoWrap}
                    aria-hidden="true"
                    animate={{
                      scale: [1.03, 1.09, 1.03],
                      x: [0, -10, 0],
                    }}
                    transition={{
                      duration: 18,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- local static hero photo */}
                    <img
                      src="/club/pan-de-jamon/hero.webp"
                      alt=""
                      className={styles.panPhoto}
                    />
                  </motion.div>

                  {/* Deep editorial vignette */}
                  <div className={styles.panScrim} aria-hidden="true" />

                  {/* Continuous golden glaze light-sweep */}
                  <motion.span
                    className={styles.sheenSweep}
                    aria-hidden="true"
                    initial={{ x: "-130%" }}
                    animate={{ x: ["-130%", "240%"] }}
                    transition={{
                      duration: 2.1,
                      repeat: Infinity,
                      repeatDelay: 4.2,
                      ease: [0.4, 0, 0.2, 1],
                    }}
                  />

                  <div className={styles.panContent}>
                    <div className={styles.panTop}>
                      <span className={styles.panBadge}>
                        <span className={styles.panBadgeDot} aria-hidden="true" />
                        01 · Pedidos de Pan de Jamón · Encargos hoy
                      </span>
                      <span className={styles.panTopArrow} aria-hidden="true">
                        <ArrowUpRight size={20} />
                      </span>
                    </div>

                    <div className={styles.panBody}>
                      <h2 className={styles.panTitle}>
                        VENTA
                        <em>Online.</em>
                      </h2>
                      <p className={styles.panDesc}>
                        Pedidos online de pan de jamón: elige el día, delivery o
                        retiro en local y paga fácil con pago móvil.
                      </p>

                      {/* Ticket navideño incluido */}
                      <div className={styles.panTicket}>
                        <motion.div
                          className={styles.panTicketThumb}
                          animate={{ rotate: [-3, 2, -3], y: [0, -2, 0] }}
                          transition={{
                            duration: 4.5,
                            repeat: Infinity,
                            ease: "easeInOut",
                          }}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element -- local static ticket visual */}
                          <img
                            src="/club/essential/raspadito-ticket.webp"
                            alt="Ticket navideño raspadito de La Bodega"
                          />
                        </motion.div>
                        <div className={styles.panTicketCopy}>
                          <strong>Incluye Ticket Navideño</strong>
                          <span>Raspa y gana premios en cada pan.</span>
                        </div>
                      </div>
                    </div>

                    <div className={styles.panFooter}>
                      <span className={styles.panCta}>
                        <span>Pedir pan de jamón</span>
                        <span className={styles.panCtaIcon} aria-hidden="true">
                          <ArrowUpRight size={17} />
                        </span>
                      </span>
                      <span className={styles.panMeta}>
                        Delivery · Retiro · Pago Móvil
                      </span>
                    </div>
                  </div>
                </Link>
              </MagneticCard>

              {/* 02 & 03 · SPLIT ROW: BODEGA CLUB + QUEJAS */}
              <div className={styles.splitRow}>
                <MagneticCard
                  className={styles.clubCardWrap}
                  glareColor="rgba(255, 250, 235, 0.34)"
                  delay={0.28}
                >
                  <Link href="/bodega-club" className={styles.clubCard}>
                    <motion.span
                      className={styles.clubSeal}
                      aria-hidden="true"
                      animate={{ rotate: 360 }}
                      transition={{
                        duration: 56,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                    >
                      <span className={styles.clubSealInner}>
                        B<small>DE LA CASA</small>
                      </span>
                    </motion.span>

                    <div className={styles.clubTop}>
                      <span className={styles.clubPill}>
                        <Sparkles size={13} aria-hidden="true" /> 02 · Tiene premio
                      </span>
                      <span className={styles.clubArrow} aria-hidden="true">
                        <ArrowUpRight size={18} />
                      </span>
                    </div>

                    <div className={styles.clubMain}>
                      <h2 className={styles.clubTitle}>
                        BODEGA <em>Club.</em>
                      </h2>
                      <p className={styles.clubDesc}>
                        Suma puntos, descubre premios y haz de cada visita algo más.
                      </p>
                    </div>
                  </Link>
                </MagneticCard>

                <MagneticCard
                  className={styles.feedbackCardWrap}
                  glareColor="rgba(232, 90, 52, 0.22)"
                  delay={0.34}
                >
                  <Link
                    href="/feedback?tab=urgente"
                    className={styles.feedbackCard}
                  >
                    <div className={styles.feedbackTop}>
                      <span className={styles.feedbackIcon} aria-hidden="true">
                        <MessageCircle size={19} strokeWidth={1.65} />
                      </span>
                      <span className={styles.feedbackEyebrow}>
                        03 · Módulo de quejas
                      </span>
                      <ArrowUpRight
                        className={styles.feedbackArrow}
                        size={18}
                        aria-hidden="true"
                      />
                    </div>

                    <div className={styles.feedbackMain}>
                      <h2 className={styles.feedbackTitle}>
                        Quejas
                      </h2>
                      <p className={styles.feedbackDesc}>
                        ¿Algo no salió bien? Déjanos tu queja aquí y te
                        atendemos directo.
                      </p>
                    </div>
                  </Link>
                </MagneticCard>
              </div>

              {/* 04 — 06 · COMPACT SOCIAL RAIL */}
              <motion.div
                className={styles.socialRail}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.4, ease: EDITORIAL_EASE }}
              >
                {SOCIAL_NETWORKS.map(({ name, handle, detail, href, Icon }) => (
                  <a
                    key={name}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.socialItem}
                    aria-label={`${name} de La Bodega (${handle}, abre en una pestaña nueva)`}
                  >
                    <span className={styles.socialIcon} aria-hidden="true">
                      <Icon />
                    </span>
                    <span className={styles.socialText}>
                      <strong>{name}</strong>
                      <span>{detail}</span>
                    </span>
                    <ArrowUpRight
                      className={styles.socialArrow}
                      size={16}
                      aria-hidden="true"
                    />
                  </a>
                ))}
              </motion.div>
            </section>
          </div>

          {/* Compact bottom bar */}
          <motion.footer
            className={styles.footer}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.48 }}
          >
            <span className={styles.footerNote}>
              La Bodega <span aria-hidden="true">✳</span> Siempre hay algo bueno.
            </span>
            <Link href="/" className={styles.footerLink}>
              Restaurante · Panadería <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </motion.footer>
        </div>
      </main>
    </MotionConfig>
  );
}
