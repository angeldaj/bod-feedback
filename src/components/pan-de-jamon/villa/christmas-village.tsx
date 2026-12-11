"use client";

import type { CSSProperties } from "react";
import { useRef } from "react";
import type { Product } from "@/lib/pedidos-api";
import { breadImageUrl } from "../bread-images";
import {
  BACKDROP,
  box,
  BREAD_WIDTH,
  CRATE_WIDTH,
  CRATES,
  FLOATERS,
  HOUSES,
  MIDDLE,
  type Piece,
} from "./layout";
import { useParallax } from "./use-parallax";

// Destellos dorados del cielo: posiciones fijas (x, y en %, retraso).
const SPARKLES: [number, number, number][] = [
  [8, 10, 0], [17, 34, 1.2], [27, 6, 2.1], [38, 22, 0.6], [46, 4, 1.7], [58, 16, 2.6],
  [66, 30, 0.3], [74, 8, 1.4], [84, 26, 2.2], [92, 12, 0.9], [12, 50, 1.9], [88, 46, 0.4],
];

function pieceStyle(p: Piece): CSSProperties {
  return {
    ...box(p.x, p.y, p.w),
    zIndex: p.z,
    ["--d" as string]: p.depth,
    ["--delay" as string]: `${p.delay}s`,
  };
}

function Layer({ piece }: { piece: Piece }) {
  return (
    <span
      aria-hidden="true"
      className={`villa-piece${piece.float ? " villa-piece--float" : ""}${piece.dim ? " villa-piece--dim" : ""}`}
      style={pieceStyle(piece)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- capas decorativas ya optimizadas (webp) */}
      <img src={piece.src} alt="" draggable={false} className={piece.flip ? "-scale-x-100" : undefined} />
    </span>
  );
}

/**
 * La villa navideña armada con imágenes por capas: pinos de fondo, casas con
 * el logo de La Bodega, el árbol, faroles y, al frente, un cajón por cada pan
 * de la tienda. El "3D" sale de mover cada capa distinto según su profundidad.
 */
export function ChristmasVillage({ products, onPick }: { products: Product[] | null; onPick: (product: Product) => void }) {
  const world = useRef<HTMLDivElement>(null);
  useParallax(world);
  const shelf = (products ?? []).slice(0, CRATES.length);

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
      {BACKDROP.map((p, i) => (
        <Layer key={`b${i}`} piece={p} />
      ))}
      {HOUSES.map((house) => (
        <span key={house.src} aria-hidden="true" className="villa-piece" style={pieceStyle(house)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- capa decorativa */}
          <img src={house.src} alt="" draggable={false} />
          {house.glows.map(([x, y, w, h], i) => (
            <span
              key={i}
              className="villa-glow"
              style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%`, animationDelay: `${i * 0.7}s` }}
            />
          ))}
        </span>
      ))}
      {MIDDLE.map((p, i) => (
        <Layer key={`m${i}`} piece={p} />
      ))}

      <div aria-hidden="true" className="villa-ledge" />

      {shelf.map((product, i) => {
        const { x, y } = CRATES[i];
        return (
          <button
            key={product.id}
            type="button"
            disabled={product.soldOut}
            onClick={() => onPick(product)}
            aria-label={product.soldOut ? `${product.name}, agotado` : `Ver ${product.name}`}
            className="villa-piece villa-crate"
            style={{ ...box(x, y, BREAD_WIDTH), zIndex: 6, ["--d" as string]: 0.85, ["--delay" as string]: `${1.2 + i * 0.12}s` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- capa decorativa */}
            <img
              src="/pan-de-jamon/villa/cajon.webp"
              alt=""
              draggable={false}
              className="villa-crate__box"
              style={{ width: `${(CRATE_WIDTH / BREAD_WIDTH) * 100}%` }}
            />
            {/* eslint-disable-next-line @next/next/no-img-element -- capa decorativa */}
            <img src={breadImageUrl(product.name)} alt="" draggable={false} className="villa-crate__bread" />
          </button>
        );
      })}

      {FLOATERS.map((p, i) => (
        <Layer key={`f${i}`} piece={p} />
      ))}
    </div>
  );
}
