// Dónde va cada pieza de la villa. Coordenadas en un lienzo de 1400×560 con
// el borde de la repisa en y=440: `x` es el centro, `y` la base de la pieza
// (los adornos que flotan usan y negativa: suben al cielo, junto al título),
// `w` el ancho y `depth` cuánto se mueve con el mouse (0 = pared, 1 = frente).
// Puro: sin React, para poder probarlo.

export const WORLD = { width: 1400, height: 560, shelf: 440 } as const;

export type Piece = {
  src: string;
  x: number;
  y: number;
  w: number;
  depth: number;
  /** Orden de entrada, en segundos. */
  delay: number;
  /** Al frente de lo que tenga un número menor. */
  z: number;
  flip?: boolean;
  /** Flota suave en el cielo. */
  float?: boolean;
  /** Más tenue: es el fondo. */
  dim?: boolean;
};

/** Ventanas encendidas de cada casa, en % de su caja: x, y, ancho, alto. */
export type Glow = [number, number, number, number];

export type House = Piece & { glows: Glow[] };

const V = "/pan-de-jamon/villa/";

export const BACKDROP: Piece[] = [
  { src: `${V}pinos-fondo.webp`, x: 360, y: 446, w: 780, depth: 0.12, delay: 0, z: 0, dim: true },
  { src: `${V}pinos-fondo.webp`, x: 1050, y: 446, w: 780, depth: 0.12, delay: 0.05, z: 0, dim: true, flip: true },
  { src: `${V}pino-1.webp`, x: 115, y: 446, w: 96, depth: 0.3, delay: 0.15, z: 1 },
  { src: `${V}pino-4.webp`, x: 205, y: 448, w: 118, depth: 0.32, delay: 0.25, z: 1 },
  { src: `${V}pino-2.webp`, x: 520, y: 446, w: 88, depth: 0.3, delay: 0.2, z: 1 },
  { src: `${V}pino-3.webp`, x: 630, y: 448, w: 108, depth: 0.32, delay: 0.3, z: 1 },
  { src: `${V}pino-4.webp`, x: 880, y: 447, w: 104, depth: 0.3, delay: 0.35, z: 1 },
  { src: `${V}pino-1.webp`, x: 1290, y: 446, w: 92, depth: 0.3, delay: 0.4, z: 1 },
];

export const HOUSES: House[] = [
  {
    src: `${V}casa-cabana.webp`,
    x: 330,
    y: 452,
    w: 272,
    depth: 0.5,
    delay: 0.45,
    z: 2,
    glows: [
      [29, 63, 22, 22],
      [28, 34, 12, 12],
      [64, 34, 12, 12],
    ],
  },
  {
    src: `${V}casa-kiosko.webp`,
    x: 760,
    y: 454,
    w: 205,
    depth: 0.52,
    delay: 0.6,
    z: 2,
    glows: [[48, 56, 70, 20]],
  },
  {
    src: `${V}panaderia.webp`,
    x: 1085,
    y: 452,
    w: 335,
    depth: 0.5,
    delay: 0.5,
    z: 2,
    glows: [
      [24, 73, 34, 20],
      [37, 27, 22, 12],
      [87, 47, 10, 12],
      [87, 70, 10, 12],
    ],
  },
];

export const MIDDLE: Piece[] = [
  { src: `${V}arbol.webp`, x: 530, y: 456, w: 124, depth: 0.62, delay: 0.7, z: 3 },
  { src: `${V}pino-5.webp`, x: 1305, y: 456, w: 112, depth: 0.6, delay: 0.75, z: 3 },
  { src: `${V}farol.webp`, x: 448, y: 460, w: 34, depth: 0.66, delay: 0.85, z: 3 },
  { src: `${V}farol.webp`, x: 900, y: 460, w: 34, depth: 0.66, delay: 0.9, z: 3 },
  { src: `${V}regalo-rojo.webp`, x: 600, y: 464, w: 46, depth: 0.75, delay: 1.0, z: 4 },
  { src: `${V}regalo-verde.webp`, x: 1250, y: 466, w: 50, depth: 0.75, delay: 1.05, z: 4 },
  { src: `${V}bola-dorada.webp`, x: 470, y: 468, w: 28, depth: 0.78, delay: 1.1, z: 4 },
  { src: `${V}bola-roja-chica.webp`, x: 1215, y: 468, w: 24, depth: 0.78, delay: 1.12, z: 4 },
];

export const FLOATERS: Piece[] = [
  { src: `${V}bola-roja-grande.webp`, x: 230, y: -70, w: 62, depth: 1.1, delay: 1.2, z: 5, float: true },
  { src: `${V}estrella.webp`, x: 300, y: -200, w: 40, depth: 1.25, delay: 1.3, z: 5, float: true },
  { src: `${V}bola-roja.webp`, x: 95, y: 40, w: 38, depth: 1.0, delay: 1.35, z: 5, float: true },
  { src: `${V}bola-cobre.webp`, x: 1190, y: -110, w: 66, depth: 1.15, delay: 1.25, z: 5, float: true },
  { src: `${V}copo.webp`, x: 1095, y: -230, w: 46, depth: 1.3, delay: 1.4, z: 5, float: true },
  { src: `${V}bola-dorada-grande.webp`, x: 1335, y: 10, w: 46, depth: 1.05, delay: 1.45, z: 5, float: true },
  { src: `${V}bola-dorada-chica.webp`, x: 925, y: 150, w: 26, depth: 0.9, delay: 1.5, z: 5, float: true },
];

/** Cajones de pan, en orden de llenado: primero frente a la panadería y al centro. */
export const CRATES = [
  { x: 1090, y: 478 },
  { x: 640, y: 480 },
  { x: 330, y: 478 },
  { x: 850, y: 482 },
  { x: 150, y: 480 },
] as const;

export const CRATE_WIDTH = 124;
export const BREAD_WIDTH = 156;

/** Posición CSS (en %) de una pieza dentro del lienzo. */
export function box(x: number, y: number, w: number) {
  return {
    left: `${((x - w / 2) / WORLD.width) * 100}%`,
    bottom: `${((WORLD.height - y) / WORLD.height) * 100}%`,
    width: `${(w / WORLD.width) * 100}%`,
  };
}
