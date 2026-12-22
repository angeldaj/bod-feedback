"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowRight,
  ChevronRight,
  Gift,
  Globe2,
  MessageCircle,
  ShoppingBag,
  Sparkles,
  Ticket,
  X,
} from "lucide-react";
import {
  motion,
  useReducedMotion,
} from "motion/react";
import { fetchStores } from "@/lib/pedidos-api";
import { useClub } from "./club-provider";
import { ResponsiveClubPhoto } from "../club-motion";
import heroImage from "../../../public/club/pan-de-jamon/hero.webp";
import mobileHeroImage from "../../../public/club/pan-de-jamon/hero-mobile.webp";
import ticketImage from "../../../public/club/pan-de-jamon/raspadito.webp";
import "./pan-de-jamon-launch.css";

const EASE = [0.22, 1, 0.36, 1] as const;
// Verified storefront contact, used while configured store contacts load.
const STOREFRONT_CONTACT = "584120948310";
const ORDER_MESSAGE =
  "Hola, quiero pedir pan de jamón de La Bodega. ¿Me indican disponibilidad y cómo hacer el pedido?";

function orderHref(phone: string) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(ORDER_MESSAGE)}`;
}

/** Start the same responsive request used by the hero during session recovery. */
export function PanDeJamonPreload() {
  return (
    <>
      <link
        rel="preload"
        as="image"
        href={heroImage.src}
        media="(min-width: 768px)"
        fetchPriority="high"
      />
      <link
        rel="preload"
        as="image"
        href={mobileHeroImage.src}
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
                srcSet={mobileHeroImage.src}
                type="image/webp"
              />
              <Image
                src={heroImage}
                alt="Pan de jamón de La Bodega, cortado en rebanadas sobre su tabla de madera"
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
        <div className="ham-hero-copy">
          <p className="ham-season">Ya salió del horno</p>
          <h1 id="ham-launch-title">
            Diciembre sabe <br />a pan de jamón.
          </h1>
          <p className="ham-hero-description">
            Para compartir en la mesa, llevar de visita o darte un gusto. Pídelo
            online como prefieras.
          </p>
          <div className="ham-hero-actions">
            <motion.button
              type="button"
              className="ham-action ham-action-buy"
              onClick={() => setOrderDialogOpen(true)}
              aria-haspopup="dialog"
              whileTap={reduce ? undefined : { scale: 0.98 }}
              transition={{ duration: 0.18, ease: EASE }}
            >
              <ShoppingBag size={18} aria-hidden="true" />
              Pedir online
              <ChevronRight size={17} aria-hidden="true" />
            </motion.button>
            <Link className="ham-action ham-action-ticket" href={scratchHref}>
              <span className="ham-ticket-badge" aria-hidden="true">
                <Ticket size={22} className="ham-ticket-ic" />
                <Sparkles size={13} className="ham-ticket-spark" />
              </span>
              <span className="ham-ticket-label">
                <span>{scratchLabel}</span>
                {state !== "ended" && (
                  <small>Ticket navideño con premio</small>
                )}
              </span>
              <ArrowUpRight size={18} className="ham-ticket-arrow" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="ham-ticket" aria-labelledby="ham-ticket-title">
        <div className="ham-ticket-photo">
          <Image
            src={ticketImage}
            alt="Pan de jamón de La Bodega con aceitunas y pasas, listo para compartir en Navidad"
            fill
            placeholder="blur"
            sizes="(max-width: 767px) 100vw, 510px"
          />
        </div>
        <div className="ham-ticket-copy">
          <h2 id="ham-ticket-title">
            {state === "ended"
              ? "La temporada de raspaditos terminó."
              : state === "unavailable"
                ? "Tu ticket, en el club."
                : "¿Y si tu pan trae premio?"}
          </h2>
          <p>
            {state === "ended"
              ? "Gracias por ser parte. Revisa en tu Wallet los premios que todavía tengas disponibles."
              : state === "unavailable"
                ? "La activación no está disponible por ahora. Si tienes un ticket, también puedes consultarlo en caja."
                : "Raspa el código de tu ticket y actívalo aquí. Si ganas, tu premio queda en la Wallet."}
          </p>
          {(state === "active" || state === "loading") && (
            <p>
              Tus tickets activados también cuentan para participar en el{" "}
              <strong>sorteo final de 5 increíbles premios</strong>. Lo haremos el{" "}
              <strong>6 de enero, en vivo por Instagram</strong>.
            </p>
          )}
          <Link className="ham-action ham-action-ticket ham-ticket-cta" href={scratchHref}>
            <span className="ham-ticket-badge" aria-hidden="true">
              <Ticket size={20} className="ham-ticket-ic" />
              <Sparkles size={12} className="ham-ticket-spark" />
            </span>
            <span>{scratchLabel}</span>
            <ArrowUpRight size={18} className="ham-ticket-arrow" aria-hidden="true" />
          </Link>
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
                  <Ticket size={16} aria-hidden="true" />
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
                <Gift size={16} aria-hidden="true" />
                Con {collection.required}{" "}
                {collection.required === 1
                  ? "ticket activado"
                  : "tickets activados"}
                , sumas una participación en el sorteo final.
              </p>
            </div>
          )}
        </div>
      </section>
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
        <span className="ham-order-eyebrow"><ShoppingBag size={14} aria-hidden="true" /> Del horno a tu mesa</span>
        <button
          type="button"
          aria-label="Cerrar opciones de pedido"
          onClick={() => ref.current?.close()}
        >
          <X />
        </button>
      </div>
      <h2 id="ham-order-dialog-title">Tu pan de jamón,<br /><em>a un clic.</em></h2>
      <p className="ham-order-sub" id="ham-order-description">
        Pídelo online. Nosotros lo horneamos para ti.
      </p>
      <div className="ham-order-options">
        <Link
          href="/pan-de-jamon"
          className="ham-order-option ham-order-option-web"
          onClick={() => ref.current?.close()}
        >
          <span className="ham-order-web-top">
            <span className="ham-order-online"><Globe2 size={13} aria-hidden="true" /> Tienda online</span>
            <span className="ham-order-web-note">Desde tu celular</span>
          </span>
          <span className="ham-order-web-body">
            <span className="ham-order-web-copy">
              <b>Haz tu pedido<br />en la web</b>
              <small>Elige tu pan, la fecha<br />y reserva en pocos pasos.</small>
            </span>
            <span className="ham-order-browser" aria-hidden="true">
              <span className="ham-order-browser-bar"><i /><i /><i /><Globe2 size={10} /></span>
              <span className="ham-order-browser-content"><ShoppingBag size={30} strokeWidth={1.5} /><span /><span /><span className="ham-order-browser-button">Reservar <ArrowRight size={9} /></span></span>
              <span className="ham-order-cursor"><ArrowUpRight size={21} /></span>
            </span>
          </span>
          <span className="ham-order-web-cta">Pedir online <ArrowRight size={18} aria-hidden="true" /></span>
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
