"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import {
  CircleAlert,
  Gamepad2,
  Gift,
  House,
  ReceiptText,
  ShoppingBag,
  UserRound,
  Wallet,
  SlidersHorizontal,
  ChevronLeft,
} from "lucide-react";
import { ClubProvider, useClub, type ClubMode } from "./club-provider";
import { ClubUsageTracker } from './club-usage-tracker';
import { ClubOverlays } from "./overlays";
import { LaunchCampaign } from "./launch-member-card";
import { BakingLoaf } from "./bakery-scene";
import { EssentialPreferences } from "./essential";
import { essentialFont } from "./essential-font";
import { attachClubSounds, cue } from "./essential-sound";
import "./mi-club.css";
import "./panaderia.css";
import "./pixel.css";
import "./crew.css";
import "./raspadito.css";
import "./bodingo.css";
import "./palabra.css";
import "./essential-base.css";
import "./essential.css";
import "./essential-bento-art.css";
import "./club-cinematic.css";
import { ClubBackdrop } from "./club-backdrop";
import { PanDeJamonPreload } from "./pan-de-jamon-launch";
import { WelcomeSpinDialog } from "./welcome-spin-dialog";

const TABS = [
  { sub: "", label: "Inicio", icon: House },
  { sub: "wallet", label: "Wallet", icon: Wallet },
  { sub: "pedidos", label: "Pedidos", icon: ShoppingBag },
  { sub: "canjear", label: "Canjear", icon: Gift },
  { sub: "minijuegos", label: "Minijuegos", icon: Gamepad2 },
  { sub: "actividad", label: "Actividad", icon: ReceiptText },
  { sub: "perfil", label: "Perfil", icon: UserRound },
];
const SUB_LABELS: Record<string, string> = {
  wallet: "Wallet",
  canjear: "Canjear",
  minijuegos: "Minijuegos",
  ruleta: "Ruleta",
  raspadito: "Raspadito",
  bodingo: "Bodingo",
  palabra: "Palabra del día",
  actividad: "Actividad",
  pedidos: "Pedidos",
  perfil: "Perfil",
};
const GAMES = ["minijuegos", "ruleta", "bodingo", "palabra", "raspadito"];

function EssentialFrame({ children }: { children: React.ReactNode }) {
  const club = useClub(),
    pathname = usePathname(),
    router = useRouter(),
    reduce = useReducedMotion();
  const [preferences, setPreferences] = useState(false),
    [ambient, setAmbient] = useState(true);
  const sub = pathname
      .replace(club.basePath, "")
      .replace(/^\//, "")
      .split("/")[0],
    active = GAMES.includes(sub) ? "minijuegos" : sub;
  const rootClass = `${club.themeClass} new-club minimal-club essential-root ham-campaign ${essentialFont.variable}`;
  useEffect(() => {
    if (!club.demo && !club.sessionLoading && !club.member)
      router.replace(`/login?returnTo=${encodeURIComponent(pathname)}`);
  }, [club.demo, club.sessionLoading, club.member, pathname, router]);
  useEffect(() => attachClubSounds(), []);
  if (club.sessionLoading || !club.member)
    return (
      <div className={rootClass}>
        {!sub ? (
          <PanDeJamonPreload />
        ) : (
          <link
            rel="preload"
            as="image"
            href="/club/essential/table.webp"
            fetchPriority="high"
          />
        )}
        <div className="oven-wait" role="status">
          <BakingLoaf loop />
          <p>Horneando tu cuenta…</p>
        </div>
      </div>
    );
  return (
    <div className={rootClass}>
      {!sub ? (
        <PanDeJamonPreload />
      ) : (
        <link
          rel="preload"
          as="image"
          href="/club/essential/table.webp"
          fetchPriority="high"
        />
      )}
      <ClubBackdrop paused={!ambient} seasonal />
      <a href="#club-main" className="essential-skip">
        Saltar al contenido
      </a>
      <header className="studio-header">
        <Link
          href={club.href()}
          className="studio-brand"
          aria-label="Bodega Club, inicio"
        >
          <Image src="/logo-bodega.png" alt="" width={42} height={42} />
          <span>
            Bodega <b>Club</b>
            <small>
              {club.demo ? "Vista de ejemplo" : "Tu lugar en la casa."}
            </small>
          </span>
        </Link>
        <div className="studio-head-actions">
          <button
            className="studio-icon quiet-preferences-button"
            onClick={() => setPreferences(true)}
            aria-label="Abrir preferencias"
          >
            <SlidersHorizontal aria-hidden="true" />
          </button>
        </div>
      </header>
      <main
        className={`studio-content route-${active || "inicio"}`}
        id="club-main"
        tabIndex={-1}
      >
        {club.demo && (
          <p className="essential-demo">
            Cuenta de ejemplo.{" "}
            <Link href="/login?returnTo=%2Fmi-club">Entrar a mi cuenta</Link>
          </p>
        )}
        {sub && (
          <div className="studio-breadcrumb">
            <Link href={club.href()}>
              <ChevronLeft size={15} aria-hidden="true" />
              Mi Club
            </Link>
            <span>
              {SUB_LABELS[sub] || TABS.find((t) => t.sub === active)?.label || "Mi Club"}
            </span>
          </div>
        )}
        {club.error && (
          <div className="alert essential-error" role="alert">
            <CircleAlert size={18} aria-hidden="true" />
            <span>{club.error}</span>
            <button onClick={() => void club.reload()}>Reintentar</button>
          </div>
        )}
        <LaunchCampaign key={club.member.id}>
          <motion.div
            key={pathname}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {children}
          </motion.div>
        </LaunchCampaign>
      </main>
      <footer className="studio-footer">
        <span>Bodega Club</span>
        <Link href={club.href("perfil")} className="essential-footer-profile">
          Tu perfil
        </Link>
      </footer>
      <nav className="studio-dock" aria-label="Secciones de Mi Club">
        <span className="dock-reflection" aria-hidden="true" />
        {TABS.map(({ sub, label, icon: Icon }) => (
          <Link
            key={sub}
            href={club.href(sub)}
            ref={sub === "wallet" ? club.registerWalletTarget : undefined}
            className="dock-item"
            aria-current={active === sub ? "page" : undefined}
            aria-label={
              sub === "wallet" && club.activeVouchers.length
                ? `Wallet, ${club.activeVouchers.length} vouchers activos`
                : undefined
            }
          >
            {active === sub && (
              <motion.span
                className="dock-current"
                layoutId="essential-dock-current"
                transition={
                  reduce
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 420, damping: 34 }
                }
              />
            )}
            <span className="dock-icon">
              <Icon size={22} aria-hidden="true" />
              {sub === "wallet" && club.activeVouchers.length > 0 && (
                <b aria-hidden="true">{club.activeVouchers.length}</b>
              )}
            </span>
            <span className="dock-title">{label}</span>
          </Link>
        ))}
      </nav>
      <ClubOverlays />
      <WelcomeSpinDialog />
      {preferences && (
        <EssentialPreferences
          onClose={() => setPreferences(false)}
          onChange={() => cue("tap")}
          paused={!ambient}
          onPause={() => setAmbient((v) => !v)}
        />
      )}
    </div>
  );
}

/** The same live/demo provider and session boundary; only the presentation changes. */
export function MiClubShell({
  children,
  mode = "live",
  basePath = "/mi-club",
}: {
  children: React.ReactNode;
  mode?: ClubMode;
  basePath?: string;
}) {
  return (
    <ClubProvider mode={mode} basePath={basePath}>
      {mode === 'live' && <ClubUsageTracker />}
      <EssentialFrame>{children}</EssentialFrame>
    </ClubProvider>
  );
}
