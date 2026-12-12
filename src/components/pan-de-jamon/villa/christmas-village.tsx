"use client";

import type { CSSProperties } from "react";
import { useRef } from "react";
import type { Product } from "@/lib/pedidos-api";
import { splitBreadName } from "../bread-copy";
import { PoemSign } from "../christmas-poem";
import { breadFrontUrl, breadLength } from "../bread-images";
import {
  BACKDROP,
  box,
  CHIMNEYS,
  counterSlots,
  type Stand,
  STANDS,
  standGeometry,
  FLOATERS,
  HALOS,
  HOUSES,
  MAX_BREADS,
  MIDDLE,
  type Piece,
  snowLayers,
  WORLD,
} from "./layout";
import { useParallax } from "./use-parallax";

// Destellos dorados del cielo: posiciones fijas (x, y en %, retraso).
const SPARKLES: [number, number, number][] = [
  [8, 10, 0], [17, 34, 1.2], [27, 6, 2.1], [38, 22, 0.6], [46, 4, 1.7], [58, 16, 2.6],
  [66, 30, 0.3], [74, 8, 1.4], [84, 26, 2.2], [92, 12, 0.9], [12, 50, 1.9], [88, 46, 0.4],
];

// Nieve que cae: valores fijos (sin Math.random) para que el servidor y el
// navegador pinten lo mismo. x en %, tamaño en px, duración y retraso en s.
// `big` agranda los copos de adelante; los de atrás son más chicos y lentos.
// Cada tanto cae una estrella de fieltro (que gira) o un grumo de nieve.
function flakes(count: number, seed: number, big: number, slow: number) {
  return Array.from({ length: count }, (_, i) => ({
    x: (i * 37.3 + seed) % 100,
    size: big + ((i * 7) % 5),
    fall: slow + ((i * 5) % 7),
    delay: -((i * 1.7 + seed) % 14),
    drift: ((i % 5) - 2) * 14,
    kind: i % 7 === 3 ? "star" : i % 5 === 1 ? "clump" : "ball",
  }));
}

const FRONT_FLAKES = flakes(60, 11, 4, 8);
const BACK_FLAKES = flakes(50, 23, 2, 12);

function Snowfall({ flakes: list, back }: { flakes: ReturnType<typeof flakes>; back?: boolean }) {
  return (
    <div aria-hidden="true" className={back ? "villa-snow villa-snow--back" : "villa-snow"}>
      {list.map((f, i) => (
        <span
          key={i}
          className={`villa-flake--${f.kind}`}
          style={{
            left: `${f.x}%`,
            ["--s" as string]: `${f.kind === "star" ? f.size * 2.4 : f.kind === "clump" ? f.size * 1.6 : f.size}px`,
            animationDuration: `${f.fall}s`,
            animationDelay: `${f.delay}s`,
            ["--drift" as string]: `${f.drift}px`,
          }}
        />
      ))}
    </div>
  );
}

// Luces desenfocadas del fondo (bokeh): x, y en %, diámetro en px, color.
const BOKEH: [number, number, number, string][] = [
  [6, 30, 46, "255, 196, 120"], [21, 12, 30, "255, 120, 90"], [44, 26, 38, "255, 210, 140"],
  [63, 8, 26, "160, 220, 170"], [79, 22, 52, "255, 190, 110"], [95, 6, 34, "255, 120, 90"],
];

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

/**
 * El letrero «Ver poema» cuelga en el cielo, sobre el kiosko. En el teléfono
 * se corre a la derecha para no chocar con la bolita dorada.
 */
const POEM_SIGN = { x: 760, mobileX: 815, y: 168, w: 200 } as const;
const POEM_SIGN_STYLE: CSSProperties = {
  ...box(POEM_SIGN.x, POEM_SIGN.y, POEM_SIGN.w),
  zIndex: 6,
  ["--d" as string]: 1.1,
  ["--delay" as string]: "1.55s",
  ["--mobile-offset-x" as string]: pct(POEM_SIGN.mobileX - POEM_SIGN.x, WORLD.width),
};

function pieceStyle(p: Piece): CSSProperties {
  return {
    ...box(p.x, p.y, p.w),
    zIndex: p.z,
    ["--d" as string]: p.depth,
    ["--delay" as string]: `${p.delay}s`,
    ...(p.sway !== undefined && { "--sway": `${p.sway}s` }),
    ...(p.float && p.mobileX !== undefined && {
      "--mobile-offset-x": pct(p.mobileX - p.x, WORLD.width),
    }),
  };
}

/**
 * Nieve que se va juntando encima de una pieza: tres capas, de fina a gruesa,
 * que aparecen una tras otra. Siguen el contorno de la imagen.
 */
function SnowCap({ piece }: { piece: Piece }) {
  if (!piece.snowy) return null;
  return (
    <span className={`villa-snowcap${piece.flip ? " -scale-x-100" : ""}`}>
      {snowLayers(piece.src).map((src, i) => (
        // Aparecen 1.6 s o más después de la pieza: pueden cargar sin apuro.
        // eslint-disable-next-line @next/next/no-img-element -- capa decorativa
        <img
          key={src}
          src={src}
          alt=""
          draggable={false}
          loading="lazy"
          decoding="async"
          style={{ animationDelay: `${piece.delay + 1.6 + i * 8}s` }}
        />
      ))}
    </span>
  );
}

function Layer({ piece }: { piece: Piece }) {
  const image = (
    <span className="villa-body">
      {/* eslint-disable-next-line @next/next/no-img-element -- capas decorativas ya optimizadas (webp) */}
      <img src={piece.src} alt="" draggable={false} decoding="async" className={piece.flip ? "-scale-x-100" : undefined} />
      <SnowCap piece={piece} />
    </span>
  );

  return (
    <span
      aria-hidden="true"
      className={`villa-piece${piece.float ? " villa-piece--float" : ""}${piece.sway ? " villa-piece--tree" : ""}`}
      style={pieceStyle(piece)}
    >
      {piece.float ? (
        <span className="villa-hang" style={{ animationDuration: `${piece.swingDuration}s` }}>
          <span className={piece.knot ? "villa-string villa-string--knot" : "villa-string"} />
          {image}
        </span>
      ) : image}
    </span>
  );
}

/**
 * Los panes sobre el mostrador (la base de la villa), cada uno con su letrero
 * en el frente. Cada puesto es un botón que abre el pan.
 */
function Shop({ variant, products, onPick }: { variant: keyof typeof STANDS; products: Product[]; onPick: (product: Product) => void }) {
  const counter: Stand = STANDS[variant];
  const slots = counterSlots(counter, products.length);
  const stand = standGeometry(counter);

  return (
    <div className={`villa-shop villa-shop--${variant}`}>
      {products.map((product, i) => {
        const { title } = splitBreadName(product.name);
        const length = breadLength(product.name) * stand.breadWidth;
        return (
          <button
            key={product.id}
            type="button"
            disabled={product.soldOut}
            onClick={() => onPick(product)}
            aria-label={product.soldOut ? `${product.name}, agotado` : `Ver ${product.name}`}
            className="villa-piece villa-stand"
            style={{
              ...stand.box(slots[i]),
              zIndex: 7,
              // Pegado al mostrador, que no se mueve con el mouse.
              ["--d" as string]: 0,
              ["--delay" as string]: `${1.3 + i * 0.12}s`,
            }}
          >
            {/* El pan, acostado sobre la tapa del mostrador. */}
            <span
              className="villa-stand__loaf"
              style={{ bottom: stand.loafBottom, width: `${length * 100}%`, left: `${((1 - length) / 2) * 100}%` }}
            >
              <span className="villa-stand__shadow" />
              {/* eslint-disable-next-line @next/next/no-img-element -- capa decorativa */}
              <img src={breadFrontUrl(product.name)} alt="" draggable={false} decoding="async" className="villa-stand__bread" />
              <span className="villa-stand__steam" style={{ ["--sd" as string]: `${i * 0.6}s` }}>
                <i />
                <i />
              </span>
            </span>
            {/* Su letrero, clavado en el frente del mostrador, justo debajo. */}
            <span className="villa-stand__sign" style={{ width: stand.signWidth, aspectRatio: stand.signRatio }}>
              {/* Plaquita verde con filo y letras doradas, como los letreros de los locales. */}
              {/* eslint-disable-next-line @next/next/no-img-element -- capa decorativa */}
              <img src="/pan-de-jamon/villa/letrerito-verde.webp" alt="" draggable={false} decoding="async" />
              <span className="villa-stand__name">{product.soldOut ? "Agotado" : title}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * La villa navideña armada con imágenes por capas: pinos de fondo, casas con
 * el logo de La Bodega, el árbol, faroles y, al frente, un mostrador de madera
 * con los panes de la tienda, cada uno con su letrero. El "3D" sale de mover cada capa distinto según su profundidad.
 */
export function ChristmasVillage({ products, onPick }: { products: Product[] | null; onPick: (product: Product) => void }) {
  const world = useRef<HTMLDivElement>(null);
  useParallax(world);
  const shelf = (products ?? []).slice(0, MAX_BREADS);

  return (
    <div ref={world} className="villa-world">
      {SPARKLES.map(([x, y, delay]) => (
        <span
          key={`${x}-${y}`}
          aria-hidden="true"
          className="villa-sparkle"
          style={{ left: `${x}%`, top: `${y - 45}%`, animationDelay: `${delay}s` }}
        />
      ))}
      {BOKEH.map(([x, y, size, rgb]) => (
        <span
          key={`k${x}`}
          aria-hidden="true"
          className="villa-bokeh"
          style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, ["--rgb" as string]: rgb }}
        />
      ))}
      {HALOS.filter((h) => h.tone === "sky").map((h) => (
        <span
          key={`s${h.x}`}
          aria-hidden="true"
          className="villa-halo villa-halo--sky"
          style={{ left: pct(h.x, WORLD.width), top: pct(h.y, WORLD.height), width: pct(h.r * 2, WORLD.width) }}
        />
      ))}
      {BACKDROP.map((p, i) => (
        <Layer key={`b${i}`} piece={p} />
      ))}
      {/* Copos de atrás: caen detrás de las casas, que los tapan. */}
      <Snowfall flakes={BACK_FLAKES} back />
      {HOUSES.map((house) => (
        <span key={house.src} aria-hidden="true" className="villa-piece" style={pieceStyle(house)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- capa decorativa */}
          <img src={house.src} alt="" draggable={false} decoding="async" />
          {house.glows.map(([x, y, w, h], i) => (
            <span
              key={i}
              className="villa-glow"
              style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, animationDelay: `${i * 0.7}s` }}
            />
          ))}
          <SnowCap piece={house} />
        </span>
      ))}
      {CHIMNEYS.map(([x, y]) => (
        <span
          key={`c${x}`}
          aria-hidden="true"
          className="villa-smoke"
          style={{ left: pct(x, WORLD.width), top: pct(y, WORLD.height) }}
        >
          <i />
          <i />
          <i />
        </span>
      ))}
      {MIDDLE.map((p, i) => (
        <Layer key={`m${i}`} piece={p} />
      ))}
      {HALOS.filter((h) => h.tone === "lamp").map((h, i) => (
        <span
          key={`l${h.x}`}
          aria-hidden="true"
          className="villa-halo villa-halo--lamp"
          style={{
            left: pct(h.x, WORLD.width),
            top: pct(h.y, WORLD.height),
            width: pct(h.r * 2, WORLD.width),
            animationDelay: `${i * 1.3}s`,
          }}
        />
      ))}

      <div aria-hidden="true" className="villa-ledge" />

      {/* Los panes sobre el mostrador: repartidos a lo largo en la
          computadora y juntos en el tramo visible en el teléfono. El CSS
          muestra solo uno de los dos. */}
      <Shop variant="desktop" products={shelf} onPick={onPick} />
      <Shop variant="mobile" products={shelf} onPick={onPick} />

      {FLOATERS.map((p, i) => (
        <Layer key={`f${i}`} piece={p} />
      ))}

      <PoemSign style={POEM_SIGN_STYLE} />

      <Snowfall flakes={FRONT_FLAKES} />
    </div>
  );
}
