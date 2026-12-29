"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowRight,
  CalendarClock,
  ChevronRight,
  Gift,
  Globe2,
  MessageCircle,
  ShoppingBag,
  Sparkles,
  Ticket,
  X,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { fetchStores } from "@/lib/pedidos-api";
import { useClub } from "./club-provider";
import { ResponsiveClubPhoto } from "../club-motion";
import heroDesktopImage from "../../../public/club/new-year-2027/hero-desktop.jpg";
import heroMobileImage from "../../../public/club/new-year-2027/hero-mobile.jpg";
import ticketImage from "../../../public/club/essential/raspadito-ticket.webp";
import "./pan-de-jamon-launch.css";

const EASE = [0.22, 1, 0.36, 1] as const;
const FALLBACK_DRAW_AT = "2027-01-06T20:00:00-04:00";
// Verified storefront contact, used while configured store contacts load.
const STOREFRONT_CONTACT = "584120948310";
const ORDER_MESSAGE =
  "Hola, quiero pedir pan de jamón de La Bodega para Año Nuevo. ¿Me indican disponibilidad y cómo hacer el pedido?";

function orderHref(phone: string) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(ORDER_MESSAGE)}`;
}

function drawCountdownText(drawAtIso: string | null | undefined, nowMs: number) {
  const parsed = drawAtIso ? Date.parse(drawAtIso) : NaN;
  const target = Number.isFinite(parsed) ? parsed : Date.parse(FALLBACK_DRAW_AT);
  const diffMs = target - nowMs;
  if (diffMs <= 0) return "Sorteo en vivo · 6 de enero";
  const days = Math.ceil(diffMs / 86_400_000);
  if (days === 1) return "Mañana · Sorteo 6 de enero";
  return `Faltan ${days} días · Sorteo 6 de enero`;
}

/** Start the same responsive request used by the hero during session recovery. */
export function PanDeJamonPreload() {
  return (
    <>
      <link
        rel="preload"
        as="image"
        href={heroDesktopImage.src}
        media="(min-width: 768px)"
        fetchPriority="high"
      />
      <link
        rel="preload"
        as="image"
        href={heroMobileImage.src}
        media="(max-width: 767px)"
        fetchPriority="high"
      />
    </>
  );
}

export function PanDeJamonLaunch() {
  const { ticketPromo: promo, ticketPromoLoaded: loaded, href } = useClub();
  const [contact, setContact] = useState(STOREFRONT_CONTACT);
  const [now, setNow] = useState(Date.now);
  const [orderDialogOpen, setOrderDialogOpen] = useState(false);
  const reduce = useReducedMotion();
  const hero = useRef<HTMLElement>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let alive = true;
    fetchStores()
      .then((stores) => {
        const store = stores.find(
          (item) => item.pickupEnabled && /^\d{10,15}$/.test(item.whatsapp),
        );
        if (alive && store) setContact(store.whatsapp);
      })
      .catch(() => {
        /* The verified storefront contact remains available. */
      });
    return () => {
      alive = false;
    };
  }, []);

  const end = promo ? Date.parse(promo.endsAt) : NaN;
  const state = !loaded
    ? "loading"
    : !promo || !Number.isFinite(end)
      ? "unavailable"
      : end <= now
        ? "ended"
        : "active";
  const active = state === "active";
  const scratchHref = state === "ended" ? href("wallet") : href("raspadito");
  const scratchLabel =
    state === "ended"
      ? "Ver mis premios"
      : state === "unavailable"
        ? "Ver raspadito"
        : "Activar raspadito";
  const collection =
    active &&
    promo &&
    Number.isFinite(promo.collection.required) &&
    promo.collection.required > 0
      ? promo.collection
      : null;
  const current = collection ? Math.max(0, collection.current) : 0;
  const drawEntries = active && promo && promo.drawEntries > 0 ? promo.drawEntries : 0;
  const drawBadge = drawCountdownText(promo?.drawAt, now);

  return (
    <>
      <section
        ref={hero}
        className="ham-hero"
        aria-labelledby="ham-launch-title"
      >
        <div className="ham-hero-media">
          <ResponsiveClubPhoto
            className="ham-hero-image"
            target={hero}
            startAtTop
          >
            <picture>
              <source
                media="(max-width: 767px)"
                srcSet={heroMobileImage.src}
                type="image/jpeg"
              />
              <Image
                src={heroDesktopImage}
                alt="Mesa de Año Nuevo 2027 en La Bodega con pan de jamón recién horneado y copa de espumante"
                fill
                unoptimized
                loading="eager"
                fetchPriority="high"
                placeholder="blur"
                sizes="(max-width: 767px) 100vw, 1080px"
              />
            </picture>
          </ResponsiveClubPhoto>
        </div>
        <div className="ham-hero-shade" aria-hidden="true" />
        <motion.div
          className="ham-hero-copy"
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: EASE }}
        >
          <p className="ham-season">Rumbo al 2027</p>
          <h1 id="ham-launch-title">
            Recibe el 2027
            <br />
            con tu ticket navideño.
          </h1>
          <p className="ham-hero-description">
            Activa tus raspaditos antes del 6 de enero, descubre premios al
            instante y entra en el sorteo final.
          </p>
          <div className="ham-hero-actions">
            <Link className="ham-action ham-action-ticket" href={scratchHref}>
              <span className="ham-ticket-badge" aria-hidden="true">
                <Ticket size={20} className="ham-ticket-ic" />
                <Sparkles size={12} className="ham-ticket-spark" />
              </span>
              <span className="ham-ticket-label">
                <span>{scratchLabel}</span>
                {state !== "ended" && (
                  <small>Ticket navideño con premio</small>
                )}
              </span>
              <ArrowUpRight
                size={18}
                className="ham-ticket-arrow"
                aria-hidden="true"
              />
            </Link>
            <motion.button
              type="button"
              className="ham-action ham-action-buy"
              onClick={() => setOrderDialogOpen(true)}
              aria-haspopup="dialog"
              whileTap={reduce ? undefined : { scale: 0.98 }}
              transition={{ duration: 0.18, ease: EASE }}
            >
              <ShoppingBag size={17} aria-hidden="true" />
              Pedir pan de jamón
              <ChevronRight size={16} aria-hidden="true" />
            </motion.button>
          </div>
        </motion.div>
      </section>

      <motion.section
        className="ham-ticket"
        aria-labelledby="ham-ticket-title"
        initial={false}
        whileInView={
          reduce
            ? { opacity: 1, y: 0 }
            : { opacity: [0.8, 1], y: [16, 0] }
        }
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: reduce ? 0 : 0.55, ease: EASE }}
      >
        <div className="ham-ticket-photo">
          <Image
            src={ticketImage}
            alt="Ticket navideño oficial del Raspadito de La Bodega sobre terciopelo rojo"
            fill
            placeholder="blur"
            sizes="(max-width: 767px) 100vw, 520px"
          />
        </div>
        <div className="ham-ticket-copy">
          {(state === "active" || state === "loading") && (
            <div className="ham-draw-pill">
              <CalendarClock size={14} aria-hidden="true" />
              <span>{drawBadge}</span>
            </div>
          )}
          <h2 id="ham-ticket-title">
            {state === "ended"
              ? "La temporada de raspaditos terminó."
              : state === "unavailable"
                ? "Tu ticket, en el club."
                : "Tu ticket navideño sigue jugando en 2027."}
          </h2>
          <p>
            {state === "ended"
              ? "Gracias por ser parte. Revisa en tu Wallet los premios que todavía tengas disponibles."
              : state === "unavailable"
                ? "La activación no está disponible por ahora. Si tienes un ticket, también puedes consultarlo en caja."
                : "Raspa el código de tu pan de jamón y actívalo aquí. Cada ticket suma para el sorteo final de 5 increíbles premios en vivo por Instagram."}
          </p>
          {state === "loading" && (
            <div className="ham-ticket-loading" role="status">
              <span />
              Consultando tus activaciones…
            </div>
          )}
          {collection && (
            <div className="ham-collection">
              <div className="ham-collection-heading">
                <span>
                  <Ticket size={15} aria-hidden="true" />
                  Tu avance para el sorteo
                </span>
                <strong>
                  {current} <span>de {collection.required} tickets</span>
                </strong>
              </div>
              <progress
                value={Math.min(current, collection.required)}
                max={collection.required}
                aria-label="Tickets activados para participar en el sorteo final"
              />
              <p>
                <Gift size={15} aria-hidden="true" />
                <span>
                  {drawEntries > 0 ? (
                    <>
                      <strong>
                        {drawEntries}{" "}
                        {drawEntries === 1
                          ? "participación lista."
                          : "participaciones listas."}
                      </strong>{" "}
                    </>
                  ) : null}
                  Con {collection.required}{" "}
                  {collection.required === 1
                    ? "ticket activado"
                    : "tickets activados"}
                  , sumas una participación en el sorteo del 6 de enero.
                </span>
              </p>
            </div>
          )}
          <Link className="ham-ticket-link" href={scratchHref}>
            <span>
              {state === "ended"
                ? "Ir a mi Wallet"
                : state === "unavailable"
                  ? "Consultar raspadito"
                  : "Ingresar código de ticket"}
            </span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </motion.section>
      {orderDialogOpen && (
        <HamOrderDialog
          contact={contact}
          onClose={() => setOrderDialogOpen(false)}
        />
      )}
    </>
  );
}

function HamOrderDialog({
  contact,
  onClose,
}: {
  contact: string;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    el?.addEventListener("close", onClose);
    return () => el?.removeEventListener("close", onClose);
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      className="studio-dialog ham-order-dialog"
      aria-labelledby="ham-order-dialog-title"
      aria-describedby="ham-order-description"
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close();
      }}
    >
      <div className="studio-dialog-head">
        <span className="ham-order-eyebrow">
          <ShoppingBag size={14} aria-hidden="true" /> Mesa de Año Nuevo 2027
        </span>
        <button
          type="button"
          aria-label="Cerrar opciones de pedido"
          onClick={() => ref.current?.close()}
        >
          <X />
        </button>
      </div>
      <h2 id="ham-order-dialog-title">
        Tu pan de jamón,
        <br />
        <em>para recibir el 2027.</em>
      </h2>
      <p className="ham-order-sub" id="ham-order-description">
        Pídelo online para tu cena de fin de año. Nosotros lo horneamos para ti.
      </p>
      <div className="ham-order-options">
        <Link
          href="/pan-de-jamon"
          className="ham-order-option ham-order-option-web"
          onClick={() => ref.current?.close()}
        >
          <span className="ham-order-web-top">
            <span className="ham-order-online">
              <Globe2 size={13} aria-hidden="true" /> Tienda online
            </span>
            <span className="ham-order-web-note">Desde tu celular</span>
          </span>
          <span className="ham-order-web-body">
            <span className="ham-order-web-copy">
              <b>
                Haz tu pedido
                <br />
                en la web
              </b>
              <small>
                Elige tu pan, la fecha
                <br />y reserva en pocos pasos.
              </small>
            </span>
            <span className="ham-order-browser" aria-hidden="true">
              <span className="ham-order-browser-bar">
                <i />
                <i />
                <i />
                <Globe2 size={10} />
              </span>
              <span className="ham-order-browser-content">
                <ShoppingBag size={30} strokeWidth={1.5} />
                <span />
                <span />
                <span className="ham-order-browser-button">
                  Reservar <ArrowRight size={9} />
                </span>
              </span>
              <span className="ham-order-cursor">
                <ArrowUpRight size={21} />
              </span>
            </span>
          </span>
          <span className="ham-order-web-cta">
            Pedir online <ArrowRight size={18} aria-hidden="true" />
          </span>
        </Link>
        <span className="ham-order-divider">¿Prefieres que te ayudemos?</span>
        <a
          href={orderHref(contact)}
          target="_blank"
          rel="noopener noreferrer"
          className="ham-order-option ham-order-option-ws"
          onClick={() => ref.current?.close()}
        >
          <span className="ham-order-ic" aria-hidden="true">
            <MessageCircle size={21} />
          </span>
          <span>
            <b>Conversemos por WhatsApp</b>
            <small>Consulta disponibilidad y coordina con nosotros.</small>
          </span>
          <ArrowUpRight size={18} aria-hidden="true" />
        </a>
      </div>
    </dialog>
  );
}
