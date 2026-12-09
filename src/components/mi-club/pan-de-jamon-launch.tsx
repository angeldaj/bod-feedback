"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Gift, MessageCircle, Ticket } from "lucide-react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { fetchStores } from "@/lib/pedidos-api";
import { useClub } from "./club-provider";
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
  const reduce = useReducedMotion();
  const hero = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: hero,
    offset: ["start start", "end start"],
  });
  const travel = useTransform(scrollYProgress, [0, 1], [0, 42]);
  const y = useSpring(travel, { stiffness: 100, damping: 30 });
  const scale = useTransform(scrollYProgress, [0, 1], [1.01, 1.08]);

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
          <motion.div
            className="ham-hero-image"
            style={{ y: reduce ? 0 : y, scale: reduce ? 1 : scale }}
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
          </motion.div>
        </div>
        <div className="ham-hero-shade" aria-hidden="true" />
        <div className="ham-hero-copy">
          <p className="ham-season">Ya salió del horno</p>
          <h1 id="ham-launch-title">
            Diciembre sabe <br />a pan de jamón.
          </h1>
          <p className="ham-hero-description">
            Para compartir en la mesa, llevar de visita o darte un gusto. Pídelo
            por WhatsApp.
          </p>
          <div className="ham-hero-actions">
            <motion.a
              className="ham-action ham-action-buy"
              href={orderHref(contact)}
              target="_blank"
              rel="noopener noreferrer"
              whileTap={reduce ? undefined : { scale: 0.98 }}
              transition={{ duration: 0.18, ease: EASE }}
            >
              <MessageCircle size={18} aria-hidden="true" />
              Pedir por WhatsApp
              <ArrowUpRight size={17} aria-hidden="true" />
            </motion.a>
            <Link className="ham-action ham-action-ticket" href={scratchHref}>
              <Ticket size={18} aria-hidden="true" />
              {scratchLabel}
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
          <Link className="ham-ticket-link" href={scratchHref}>
            {scratchLabel}
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
          {state === "loading" && (
            <div className="ham-ticket-loading" role="status">
              <span />
              Consultando tu colección de tickets…
            </div>
          )}
          {collection && (
            <div className="ham-collection">
              <div className="ham-collection-heading">
                <span>
                  <Ticket size={16} aria-hidden="true" />
                  Tu colección
                </span>
                <strong>
                  {current} <span>de {collection.required} tickets</span>
                </strong>
              </div>
              <progress
                value={Math.min(current, collection.required)}
                max={collection.required}
                aria-label="Colección de tickets de pan de jamón"
              />
              <p>
                <Gift size={16} aria-hidden="true" />
                Con {collection.required}{" "}
                {collection.required === 1
                  ? "ticket activado"
                  : "tickets activados"}
                , un pan de jamón de regalo.
              </p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
