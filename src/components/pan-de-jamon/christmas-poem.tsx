"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, useAnimate, usePresence, useReducedMotion } from "motion/react";
import { X } from "lucide-react";

/** Estrofas del poema de Navidad, en el orden en que se leen. */
export const POEM = [
  "Cerraremos los ojos y, al abrirlos, sonará la Billo’s. Papá y mamá estarán en la sala de la casa; chasquearemos los dedos y seremos nuevamente sus niños.",
  "Nos comprarán la pinta del 24 y cinco cajas de estrellitas; con ellas alumbraremos la oscuridad que intentó opacarnos. Nos llenaremos de valentía y, con una cebollita y un siete colores, dibujaremos un nuevo comienzo.",
  "Escucharemos, en los minutos previos, la icónica «Faltan cinco pa’ las doce»… y entonces los abrazos se dispersarán sideralmente por todas las épocas y lugares.",
  "El silencio se abrirá paso y hará volver en el recuerdo a los ausentes, y el humo del compromiso se posará sobre nuestros hombros: seguir el legado de una Venezuela que jamás se fue y que volverá a vestirse con sus mejores galas.",
] as const;

export const POEM_CLOSING = ["Dios bendiga a este país…", "¡Feliz Navidad!"] as const;

/** La tarjeta nunca pasa del 95 % del ancho de la pantalla. */
const MAX_WIDTH_SHARE = 0.95;
/** Ancho desde el que se empieza a buscar en la computadora. */
const MIN_WIDTH = 560;
/** Aire que queda arriba y abajo de la tarjeta, en total. */
const VIEW_MARGIN = 32;
const FONT = { phone: 15, desktop: 19, min: 11 } as const;
const EASE = [0.22, 1, 0.36, 1] as const;

const noop = () => () => {};
/** true solo en el navegador: el diálogo va en un portal a <body>. */
const useMounted = () => useSyncExternalStore(noop, () => true, () => false);

/**
 * Busca el ancho más angosto con el que el poema entra entero en la altura de
 * la pantalla, sin desplazarse. Si ni al 95 % del ancho entra, achica la letra.
 * Mide la tarjeta de verdad (sin transformar) y la deja con ese tamaño.
 */
function fitCard(card: HTMLElement) {
  const maxWidth = Math.floor(window.innerWidth * MAX_WIDTH_SHARE);
  const maxHeight = window.innerHeight - VIEW_MARGIN;
  const fitsAt = (width: number) => {
    card.style.width = `${width}px`;
    return card.offsetHeight <= maxHeight;
  };

  card.style.maxHeight = "none";
  let font: number = window.innerWidth < 640 ? FONT.phone : FONT.desktop;
  card.style.setProperty("--poema-font", `${font}px`);

  let width = Math.min(MIN_WIDTH, maxWidth);
  if (!fitsAt(width)) {
    if (fitsAt(maxWidth)) {
      // Entre el ancho que no alcanza y el que sí: el más angosto que sirve.
      let low = width;
      let high = maxWidth;
      while (high - low > 8) {
        const mid = Math.round((low + high) / 2);
        if (fitsAt(mid)) high = mid;
        else low = mid;
      }
      width = high;
    } else {
      width = maxWidth;
      while (font > FONT.min && !fitsAt(width)) {
        font -= 0.5;
        card.style.setProperty("--poema-font", `${font}px`);
      }
    }
  }
  card.style.width = `${width}px`;
  const height = card.offsetHeight;
  // Si aun así no entra (pantallas muy bajitas), el texto se desplaza adentro.
  card.style.maxHeight = `${maxHeight}px`;
  return { width, height: Math.min(height, maxHeight) };
}

/**
 * Cómo arranca la tarjeta: encima del letrero, con su tamaño. Desde ahí se
 * agranda hasta el centro de la pantalla (y vuelve al cerrarse).
 */
function fromSign(sign: DOMRect, card: { width: number; height: number }) {
  return {
    x: sign.left + sign.width / 2 - window.innerWidth / 2,
    y: sign.top + sign.height / 2 - window.innerHeight / 2,
    scaleX: sign.width / card.width,
    scaleY: sign.height / card.height,
  };
}

/**
 * El poema en primer plano: una tarjeta que sale del letrero de la villa y
 * se agranda hasta el centro. Se cierra con la X, tocando afuera o con Escape.
 */
function PoemDialog({ origin, onClose }: { origin: DOMRect; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<ReturnType<typeof fromSign> | null>(null);
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const [isPresent, safeToRemove] = usePresence();
  const reduce = useReducedMotion();

  // Antes de pintar: se ajusta el tamaño y arranca desde el letrero.
  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const start = fromSign(origin, fitCard(card));
    startRef.current = start;
    animate(".poema-backdrop", { opacity: [0, 1] }, { duration: 0.35 });
    if (reduce) {
      animate(card, { opacity: [0, 1] }, { duration: 0.25 });
      animate(".poema-card__inner", { opacity: [0, 1] }, { duration: 0.25 });
      return;
    }
    animate(
      card,
      {
        x: [start.x, 0],
        y: [start.y, 0],
        scaleX: [start.scaleX, 1],
        scaleY: [start.scaleY, 1],
        opacity: [0.6, 1],
      },
      { duration: 0.6, ease: EASE },
    );
    animate(".poema-card__inner", { opacity: [0, 1], y: [12, 0] }, { delay: 0.4, duration: 0.45, ease: EASE });
  }, [animate, origin, reduce]);

  // Al cerrarse, la tarjeta vuelve a meterse en el letrero.
  useEffect(() => {
    if (isPresent) return;
    const card = cardRef.current;
    const start = startRef.current;
    animate(".poema-card__inner", { opacity: 0 }, { duration: 0.12 });
    animate(".poema-backdrop", { opacity: 0 }, { duration: 0.4 });
    const back =
      card && start && !reduce
        ? animate(card, { ...start, opacity: 0 }, { duration: 0.4, ease: EASE })
        : card
          ? animate(card, { opacity: 0 }, { duration: 0.25 })
          : null;
    if (back) void back.then(() => safeToRemove());
    else safeToRemove();
  }, [animate, isPresent, reduce, safeToRemove]);

  // Si cambia el tamaño de la pantalla (o se gira el teléfono), se vuelve a ajustar.
  useEffect(() => {
    const refit = () => cardRef.current && fitCard(cardRef.current);
    window.addEventListener("resize", refit);
    return () => window.removeEventListener("resize", refit);
  }, []);

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, []);

  // Escape cierra; Tab no se sale del diálogo.
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Tab" || !cardRef.current) return;
    const focusable = Array.from(cardRef.current.querySelectorAll<HTMLElement>("button, [tabindex='0']"));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  };

  // Todo arranca invisible: la animación lo muestra en cuanto la tarjeta tiene su tamaño.
  return (
    <div ref={scope} className="poema-layer" onKeyDown={onKeyDown}>
      <div aria-hidden="true" className="poema-backdrop" style={{ opacity: 0 }} onClick={onClose} />
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="poema-titulo"
        className="poema-card"
        style={{ opacity: 0 }}
      >
        <div className="poema-card__inner" style={{ opacity: 0 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- adorno local ya optimizado (webp) */}
          <img src="/pan-de-jamon/villa/acebo.webp" alt="" className="poema-card__holly" draggable={false} />
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Cerrar el poema" className="poema-card__close">
            <X size={22} strokeWidth={2.2} aria-hidden="true" />
          </button>
          {/* Normalmente entra entero; solo en pantallas muy bajitas se desplaza. */}
          <div className="poema-card__scroll" tabIndex={0}>
            <p className="poema-card__eyebrow">Poema de Navidad</p>
            <h2 id="poema-titulo" className="poema-card__title">
              Cerraremos los ojos
            </h2>
            <span aria-hidden="true" className="poema-card__rule" />
            {POEM.map((stanza) => (
              <p key={stanza.slice(0, 24)} className="poema-card__stanza">
                {stanza}
              </p>
            ))}
            <p className="poema-card__closing">
              {POEM_CLOSING[0]}
              <br />
              <strong>{POEM_CLOSING[1]}</strong>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Letrero de madera que cuelga en el cielo de la villa, sobre el kiosko, con
 * «Ver poema». Al tocarlo, el poema sale de él y se abre en primer plano.
 * Las coordenadas (en el lienzo de 1400×650 de la villa) las pone `style`.
 */
export function PoemSign({ style }: { style: CSSProperties }) {
  const signRef = useRef<HTMLButtonElement>(null);
  const mounted = useMounted();
  const [origin, setOrigin] = useState<DOMRect | null>(null);
  const [open, setOpen] = useState(false);

  const show = () => {
    if (!signRef.current) return;
    setOrigin(signRef.current.getBoundingClientRect());
    setOpen(true);
  };

  // Al cerrarse vuelve al letrero: con el diálogo abierto la página no se desplaza.
  const close = () => setOpen(false);

  return (
    <>
      <span className="villa-piece villa-piece--float villa-poem" style={style}>
        <span className="villa-hang">
          <span aria-hidden="true" className="villa-poem__string villa-poem__string--left" />
          <span aria-hidden="true" className="villa-poem__string villa-poem__string--right" />
          <button
            ref={signRef}
            type="button"
            onClick={show}
            aria-haspopup="dialog"
            aria-expanded={open}
            className="villa-poem__sign"
            // Mientras el poema está abierto (o volviendo), el letrero "está" en la tarjeta.
            style={{ visibility: origin ? "hidden" : undefined }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- capa decorativa ya optimizada (webp) */}
            <img src="/pan-de-jamon/villa/letrerito.webp" alt="" width={480} height={166} draggable={false} decoding="async" />
            <span className="villa-poem__label">Ver poema</span>
          </button>
        </span>
      </span>
      {mounted &&
        createPortal(
          <AnimatePresence
            onExitComplete={() => {
              setOrigin(null);
              signRef.current?.focus({ preventScroll: true });
            }}
          >
            {open && origin && <PoemDialog key="poema" origin={origin} onClose={close} />}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
