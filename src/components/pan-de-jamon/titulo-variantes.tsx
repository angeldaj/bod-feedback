"use client";

import { useEffect, useState, type CSSProperties } from "react";
import "./titulo-variantes.css";

/**
 * Prueba temporal de diseños para el título «Nuestros panes de jamón». El
 * selector aparece solo en desarrollo o con `?titulos` en la URL; sin él se
 * ve el título de siempre. Cuando se elija uno, se deja fijo y se borra este
 * archivo con su CSS.
 */
const TITULOS = [
  { id: "0", name: "Actual (Playfair)" },
  { id: "1", name: "Chewy blanco" },
  { id: "2", name: "Cinta de cuadros" },
  { id: "3", name: "Guirnalda de pino" },
  { id: "4", name: "Banderín de plaquitas" },
  { id: "5", name: "Dos niveles" },
  { id: "6", name: "Corteza de pan" },
  { id: "7", name: "Con nieve" },
  { id: "8", name: "Tabla clavada" },
  { id: "9", name: "Acebo en vez de línea" },
  { id: "10", name: "Luces de feria" },
] as const;

type TituloId = (typeof TITULOS)[number]["id"];

const TEXT = "Nuestros panes de jamón";
const STORAGE_KEY = "navidad-titulo";
const FONTS_URL = "https://fonts.googleapis.com/css2?family=Yellowtail&display=swap";
const T = "/pan-de-jamon/titulo/";
const V = "/pan-de-jamon/villa/";

function useTituloVariante() {
  const [enabled, setEnabled] = useState(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const on = process.env.NODE_ENV !== "production" || new URLSearchParams(window.location.search).has("titulos");
    if (!on) return;
    const saved = TITULOS.findIndex((t) => t.id === window.localStorage.getItem(STORAGE_KEY));
    // Se lee después de montar para no desincronizar el HTML del servidor.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEnabled(true);
    if (saved > 0) setIndex(saved);
    if (!document.getElementById("navidad-titulos-fonts")) {
      const link = document.createElement("link");
      link.id = "navidad-titulos-fonts";
      link.rel = "stylesheet";
      link.href = FONTS_URL;
      document.head.appendChild(link);
    }
  }, []);

  const go = (step: number) =>
    setIndex((i) => {
      const next = (i + step + TITULOS.length) % TITULOS.length;
      window.localStorage.setItem(STORAGE_KEY, TITULOS[next].id);
      return next;
    });

  return { enabled, index, go };
}

const H2 = "m-0 text-balance text-center";

/** Un cordel en curva con una plaquita de madera por letra. */
function BuntingLine({ text }: { text: string }) {
  const letters = text.replace(/ /g, "").length;
  let n = 0;
  return (
    <span className="tv-bunting">
      <svg className="tv-bunting__cord" viewBox="0 0 100 20" preserveAspectRatio="none">
        <path d="M 0 2 Q 50 26 100 2" />
      </svg>
      <span className="tv-bunting__row">
        {text.split(" ").map((word) => (
          <span key={word} className="tv-bunting__word">
            {[...word].map((ch, i) => {
              const k = n++;
              // Cada plaquita baja siguiendo la parábola del cordel.
              const t = letters > 1 ? k / (letters - 1) : 0.5;
              return (
                <span
                  key={i}
                  className="tv-bunting__tag"
                  style={{ "--drop": 4 * t * (1 - t), "--sd": `${(k % 5) * 0.35}s` } as CSSProperties}
                >
                  {ch}
                </span>
              );
            })}
          </span>
        ))}
      </span>
    </span>
  );
}

/** En la computadora un solo cordel; en el teléfono, dos. */
function Bunting() {
  return (
    <h2 id="navidad-panes" aria-label={TEXT} className="tv-bunting-set m-0">
      <span aria-hidden="true" className="tv-bunting-set__one">
        <BuntingLine text={TEXT} />
      </span>
      <span aria-hidden="true" className="tv-bunting-set__two">
        <BuntingLine text="Nuestros panes" />
        <BuntingLine text="de jamón" />
      </span>
    </h2>
  );
}

function Variant({ id }: { id: TituloId }) {
  switch (id) {
    case "1":
      return (
        <>
          <h2 id="navidad-panes" className={`${H2} tv-chewy text-[40px] md:text-[60px]`}>
            {TEXT}
          </h2>
          <span aria-hidden="true" className="navidad-divider" />
        </>
      );
    case "2":
      return (
        <div className="tv-ribbon">
          {/* eslint-disable-next-line @next/next/no-img-element -- prueba temporal */}
          <img src={`${T}cinta.webp`} alt="" aria-hidden="true" className="tv-ribbon__img" />
          <h2 id="navidad-panes" className={`${H2} tv-chewy tv-ribbon__text text-[22px] md:text-[48px]`}>
            {TEXT}
          </h2>
        </div>
      );
    case "3":
      return (
        <div className="tv-garland">
          {/* eslint-disable-next-line @next/next/no-img-element -- prueba temporal */}
          <img src={`${T}guirnalda.webp`} alt="" aria-hidden="true" className="tv-garland__img" />
          <h2 id="navidad-panes" className={`${H2} tv-chewy text-[40px] md:text-[60px]`}>
            {TEXT}
          </h2>
        </div>
      );
    case "4":
      return <Bunting />;
    case "5":
      return (
        <>
          <h2 id="navidad-panes" className={`${H2} tv-two`}>
            <span className="tv-two__small">Nuestros</span>
            <span className="tv-chewy tv-two__big">panes de jamón</span>
          </h2>
          <span aria-hidden="true" className="navidad-divider" />
        </>
      );
    case "6":
      return (
        <>
          <h2 id="navidad-panes" className={`${H2} tv-crust text-[42px] md:text-[66px]`}>
            {TEXT}
          </h2>
          <span aria-hidden="true" className="navidad-divider" />
        </>
      );
    case "7":
      return (
        <div className="tv-snow">
          <h2 id="navidad-panes" data-text={TEXT} className={`${H2} tv-snow__text text-[40px] md:text-[60px]`}>
            {TEXT}
          </h2>
          <span aria-hidden="true" className="tv-snow__flakes">
            {Array.from({ length: 14 }, (_, i) => (
              <i key={i} style={{ "--x": `${(i * 7.3 + 3) % 100}%`, "--fd": `${(i % 7) * 0.7}s`, "--fs": `${5 + (i % 4) * 2}px` } as CSSProperties} />
            ))}
          </span>
        </div>
      );
    case "8":
      return (
        <h2 id="navidad-panes" className={`${H2} tv-chewy tv-plank text-[28px] md:text-[46px]`}>
          {TEXT}
        </h2>
      );
    case "9":
      return (
        <>
          <h2 id="navidad-panes" className={`${H2} tv-chewy text-[40px] md:text-[60px]`}>
            {TEXT}
          </h2>
          <span aria-hidden="true" className="tv-holly">
            {/* eslint-disable-next-line @next/next/no-img-element -- prueba temporal */}
            <img src={`${V}acebo.webp`} alt="" />
          </span>
        </>
      );
    case "10":
      return (
        <div className="tv-marquee">
          <h2 id="navidad-panes" className={`${H2} tv-chewy tv-marquee__text text-[30px] md:text-[52px]`}>
            {TEXT}
          </h2>
        </div>
      );
    default:
      return (
        <>
          <h2 id="navidad-panes" className={`${H2} navidad-title font-serif text-[36px] font-semibold leading-[1.05] md:text-[54px]`}>
            {TEXT}
          </h2>
          <span aria-hidden="true" className="navidad-divider" />
        </>
      );
  }
}

/** El título de la sección de panes, con el selector de prueba debajo. */
export function PanesTitle() {
  const { enabled, index, go } = useTituloVariante();
  const titulo = TITULOS[enabled ? index : 0];
  return (
    <>
      <div className="tv-wrap" data-titulo={titulo.id}>
        <Variant id={titulo.id} />
      </div>
      {enabled && (
        <div className="tv-picker" role="group" aria-label="Probar diseños del título">
          <button type="button" onClick={() => go(-1)} aria-label="Diseño anterior">
            ‹
          </button>
          <span aria-live="polite">
            <b>
              {titulo.id}/{TITULOS.length - 1}
            </b>{" "}
            {titulo.name}
          </span>
          <button type="button" onClick={() => go(1)} aria-label="Diseño siguiente">
            ›
          </button>
        </div>
      )}
    </>
  );
}
