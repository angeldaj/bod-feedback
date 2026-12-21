"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, Sparkles, X } from "lucide-react";
import { useClub } from "./club-provider";
import { cue } from "./essential-sound";

const PENDING_KEY = (memberId: string) =>
  `bodega-club-welcome-spin:pending:${memberId}`;
const SEEN_KEY = (memberId: string) =>
  `bodega-club-welcome-spin:seen:${memberId}`;
const NEW_MEMBER_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Marca que el socio acaba de registrarse para mostrar el aviso de tirada gratis al abrir Mi Club. */
export function markWelcomeSpinPending(memberId: string): void {
  try {
    window.localStorage.setItem(PENDING_KEY(memberId), "1");
  } catch {
    // Sin storage (modo privado / SSR) el flujo de registro sigue normal.
  }
}

function isRecentlyRegistered(createdAt?: string): boolean {
  if (!createdAt) return false;
  const ts = new Date(createdAt).getTime();
  if (Number.isNaN(ts)) return false;
  const age = Date.now() - ts;
  return age >= 0 && age <= NEW_MEMBER_WINDOW_MS;
}

function shouldOpenForMember(
  memberId: string,
  createdAt: string | undefined,
  hasSpunBefore: boolean,
  demo: boolean,
): boolean {
  try {
    const forcePreview =
      new URLSearchParams(window.location.search).get("welcomeSpin") === "1";
    if (forcePreview) return true;
    if (demo) return false;

    if (window.localStorage.getItem(SEEN_KEY(memberId)) === "1") {
      return false;
    }
    if (window.localStorage.getItem(PENDING_KEY(memberId)) === "1") {
      return true;
    }
    return !hasSpunBefore && isRecentlyRegistered(createdAt);
  } catch {
    return false;
  }
}

function markSeen(memberId: string, demo: boolean): void {
  if (demo) return;
  try {
    window.localStorage.setItem(SEEN_KEY(memberId), "1");
    window.localStorage.removeItem(PENDING_KEY(memberId));
  } catch {
    // Ignoramos errores de storage.
  }
}

/**
 * Diálogo de bienvenida que anuncia la tirada gratis de la Ruleta
 * la primera vez que un socio recién registrado abre Mi Club.
 */
export function WelcomeSpinDialog() {
  const { member, demo, spins, spinsLoaded, href, overlay } = useClub();
  const pathname = usePathname();
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  const onRuleta = pathname.endsWith("/ruleta");
  const canSpin = Boolean(spinsLoaded && spins?.wheel && spins.available > 0);

  useEffect(() => {
    if (!member || !canSpin || onRuleta || overlay || open) return;
    const hasSpunBefore = (spins?.recent.length ?? 0) > 0;
    if (!shouldOpenForMember(member.id, member.createdAt, hasSpunBefore, demo)) {
      return;
    }
    const id = window.requestAnimationFrame(() => {
      markSeen(member.id, demo);
      setOpen(true);
    });
    return () => window.cancelAnimationFrame(id);
  }, [member, canSpin, onRuleta, overlay, open, spins?.recent.length, demo]);

  useEffect(() => {
    const el = dialogRef.current;
    if (!open || !el) return;
    if (!el.open) el.showModal();
    const handleClose = () => setOpen(false);
    el.addEventListener("close", handleClose);
    return () => el.removeEventListener("close", handleClose);
  }, [open]);

  if (!open || !member || !spins) return null;

  const firstName = member.firstName?.trim();
  const plural = spins.available > 1;

  function dismiss() {
    dialogRef.current?.close();
    setOpen(false);
  }

  function goToWheel() {
    cue("tap");
    dialogRef.current?.close();
    setOpen(false);
    router.push(href("ruleta"));
  }

  return (
    <dialog
      ref={dialogRef}
      className="studio-dialog welcome-spin-dialog"
      aria-labelledby="welcome-spin-title"
      aria-describedby="welcome-spin-desc"
    >
      <div className="welcome-spin-media">
        <Image
          src="/club/essential/ruleta-game.webp"
          alt="Ruleta de premios de Bodega Club"
          width={1200}
          height={720}
          priority
        />
        <span className="welcome-spin-badge">
          <Sparkles size={13} aria-hidden="true" />
          Regalo de bienvenida
        </span>
        <button
          type="button"
          className="welcome-spin-close"
          onClick={dismiss}
          aria-label="Cerrar aviso"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="welcome-spin-body">
        <h2 id="welcome-spin-title">
          {firstName ? `¡Hola, ${firstName}! ` : ""}
          {plural
            ? `Tienes ${spins.available} tiradas gratis`
            : "Tienes 1 tirada gratis en la Ruleta"}
        </h2>
        <p id="welcome-spin-desc">
          Por registrarte en Bodega Club te regalamos una tirada de bienvenida.
          Gira la Ruleta y gana puntos o premios directos para tu Wallet.
        </p>

        <div className="welcome-spin-actions">
          <button
            type="button"
            className="welcome-spin-cta"
            autoFocus
            onClick={goToWheel}
          >
            <span>Girar la Ruleta</span>
            <ArrowRight size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="welcome-spin-later"
            onClick={dismiss}
          >
            Más tarde
          </button>
        </div>
      </div>
    </dialog>
  );
}
