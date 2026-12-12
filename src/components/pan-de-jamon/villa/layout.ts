// Dónde va cada pieza de la villa. Coordenadas en un lienzo de 1400×650. La
// base es un mostrador: su tabla honda va de y=440 (donde se paran las casas)
// a y≈535, y su frente de paneles hasta y=640. `x` es el centro, `y` la base de la pieza
// (los adornos colgantes pueden usar y negativa para quedar en el cielo),
// `w` el ancho y `depth` cuánto se mueve con el mouse (0 = pared, 1 = frente).
// Puro: sin React, para poder probarlo.

export const WORLD = { width: 1400, height: 650, shelf: 440 } as const;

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
  /** Árbol que se sacude estirándose y encogiéndose: segundos por vaivén. */
  sway?: number;
  /** Junta nieve encima (capas de `public/pan-de-jamon/villa/nieve/`). */
  snowy?: boolean;
} & (
  | { float?: false }
  | {
      float: true;
      swingDuration: number;
      knot?: boolean;
      /** Centro horizontal al recortarse la villa en el teléfono. */
      mobileX?: number;
    }
);

/** Ventanas encendidas de cada casa, en % de su caja: x, y, ancho, alto. */
export type Glow = [number, number, number, number];

export type House = Piece & { glows: Glow[] };

const V = "/pan-de-jamon/villa/";

// El bosque del fondo ya viene atenuado y con los bordes desvanecidos en la
// imagen (`scripts/generate-pinos-fondo-dim.py`): así no cuesta filtros ni
// máscara en cada repintado.
export const BACKDROP: Piece[] = [
  { src: `${V}pinos-fondo-dim.webp`, x: 360, y: 446, w: 780, depth: 0.12, delay: 0, z: 0 },
  { src: `${V}pinos-fondo-dim.webp`, x: 1050, y: 446, w: 780, depth: 0.12, delay: 0.05, z: 0, flip: true },
  { src: `${V}pino-1.webp`, x: 115, y: 446, w: 96, depth: 0.3, delay: 0.15, z: 1, sway: 4.6, snowy: true },
  { src: `${V}pino-4.webp`, x: 205, y: 448, w: 118, depth: 0.32, delay: 0.25, z: 1, sway: 5.3, snowy: true },
  { src: `${V}pino-2.webp`, x: 520, y: 446, w: 88, depth: 0.3, delay: 0.2, z: 1, sway: 4.2, snowy: true },
  { src: `${V}pino-3.webp`, x: 630, y: 448, w: 108, depth: 0.32, delay: 0.3, z: 1, sway: 5.8, snowy: true },
  { src: `${V}pino-4.webp`, x: 880, y: 447, w: 104, depth: 0.3, delay: 0.35, z: 1, sway: 4.9, snowy: true },
  { src: `${V}pino-1.webp`, x: 1290, y: 446, w: 92, depth: 0.3, delay: 0.4, z: 1, sway: 5.5, snowy: true },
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
    snowy: true,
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
    snowy: true,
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
    snowy: true,
    glows: [
      [24, 73, 34, 20],
      [37, 27, 22, 12],
      [87, 47, 10, 12],
      [87, 70, 10, 12],
    ],
  },
];

export const MIDDLE: Piece[] = [
  { src: `${V}arbol.webp`, x: 530, y: 456, w: 124, depth: 0.62, delay: 0.7, z: 3, sway: 4.4, snowy: true },
  { src: `${V}pino-5.webp`, x: 1305, y: 456, w: 112, depth: 0.6, delay: 0.75, z: 3, sway: 5.1, snowy: true },
  { src: `${V}farol.webp`, x: 448, y: 460, w: 34, depth: 0.66, delay: 0.85, z: 3 },
  { src: `${V}farol.webp`, x: 900, y: 460, w: 34, depth: 0.66, delay: 0.9, z: 3 },
  { src: `${V}regalo-rojo.webp`, x: 600, y: 464, w: 46, depth: 0.75, delay: 1.0, z: 4 },
  { src: `${V}regalo-verde.webp`, x: 1250, y: 466, w: 50, depth: 0.75, delay: 1.05, z: 4 },
  { src: `${V}bola-dorada.webp`, x: 470, y: 468, w: 28, depth: 0.78, delay: 1.1, z: 4 },
  { src: `${V}bola-roja-chica.webp`, x: 1215, y: 468, w: 24, depth: 0.78, delay: 1.12, z: 4 },
];

export const FLOATERS: Piece[] = [
  { src: `${V}bola-roja-grande.webp`, x: 230, y: -10, w: 62, depth: 1.1, delay: 1.2, z: 5, float: true, swingDuration: 5.8, knot: true },
  { src: `${V}estrella.webp`, x: 300, y: -56, w: 40, depth: 1.25, delay: 1.3, z: 5, float: true, swingDuration: 4.7 },
  { src: `${V}bola-roja.webp`, x: 95, y: 40, w: 38, depth: 1.0, delay: 1.35, z: 5, float: true, swingDuration: 5.2 },
  { src: `${V}bola-cobre.webp`, x: 980, mobileX: 1155, y: 25, w: 66, depth: 1.15, delay: 1.25, z: 5, float: true, swingDuration: 6.4 },
  { src: `${V}copo.webp`, x: 1052, mobileX: 1095, y: -38, w: 46, depth: 1.3, delay: 1.4, z: 5, float: true, swingDuration: 5.5 },
  { src: `${V}bola-dorada-grande.webp`, x: 1335, y: 10, w: 46, depth: 1.05, delay: 1.45, z: 5, float: true, swingDuration: 6.8 },
  { src: `${V}bola-dorada-chica.webp`, x: 925, mobileX: 685, y: 150, w: 26, depth: 0.9, delay: 1.5, z: 5, float: true, swingDuration: 4.4, knot: true },
];

/**
 * Los panes se exhiben sobre la base de la villa, que es un mostrador
 * (`repisa.webp`): acostados en la tabla, cerca del borde de adelante, y con
 * su letrero clavado en el frente de paneles. Así quedan por debajo de la
 * línea donde se paran las casas y no las tapan.
 */
export const DISPLAY = {
  /** Donde se apoya el pan, en la tabla. */
  breadBase: 530,
  /** Centro del letrero, sobre los paneles del frente. */
  sign: 606,
} as const;

/** Un tramo del mostrador donde se reparten los panes, y su tamaño. */
export type Stand = {
  left: number;
  right: number;
  /** Ancho de cada pan y de su letrero, y proporción (ancho/alto) del letrero. */
  bread: number;
  signWidth: number;
  signRatio: number;
};

/**
 * En la computadora se ve la villa entera y los panes se reparten a lo
 * largo. En el teléfono solo se ve la parte derecha de la villa (x ≈ 625–1195
 * en 360px), así que ahí se juntan en ese tramo, más chicos, con letreros
 * más altos para que el nombre se lea. En teléfonos más anchos el CSS los
 * agranda (ver .villa-shop--mobile).
 */
export const STANDS = {
  desktop: { left: 100, right: 1300, bread: 214, signWidth: 150, signRatio: 480 / 166 },
  mobile: { left: 628, right: 1192, bread: 108, signWidth: 110, signRatio: 1.85 },
} as const satisfies Record<string, Stand>;

/** Cuántos panes caben en el mostrador. */
export const MAX_BREADS = 5;

/**
 * Centro de cada pan en su tramo: repartidos a lo ancho, cada uno en el
 * medio de su parte. Con menos panes quedan más separados.
 */
export function counterSlots(c: Stand, count: number): number[] {
  const n = Math.min(Math.max(count, 0), MAX_BREADS);
  const span = (c.right - c.left) / Math.max(n, 1);
  return Array.from({ length: n }, (_, i) => Math.round(c.left + span * (i + 0.5)));
}

/**
 * La caja de cada puesto del mostrador: el botón cubre el pan y su letrero.
 * Arriba deja aire para que el pan se levante al pasarle el mouse. Dentro,
 * el pan se apoya en la tabla y el letrero queda centrado abajo.
 */
export function standGeometry(c: Stand) {
  const width = Math.max(c.bread, c.signWidth);
  const top = DISPLAY.breadBase - c.bread * 0.45;
  const bottom = DISPLAY.sign + c.signWidth / c.signRatio / 2;
  const height = bottom - top;
  return {
    box: (x: number) => ({
      ...box(x, bottom, width),
      height: `${(height / WORLD.height) * 100}%`,
    }),
    loafBottom: `${((bottom - DISPLAY.breadBase) / height) * 100}%`,
    breadWidth: c.bread / width,
    signWidth: `${(c.signWidth / width) * 100}%`,
    signRatio: c.signRatio,
  };
}

/** Halos de luz: los faroles encendidos y el resplandor tibio detrás de la panadería. */
export const HALOS: { x: number; y: number; r: number; tone: "lamp" | "sky" }[] = [
  { x: 448, y: 340, r: 46, tone: "lamp" },
  { x: 900, y: 340, r: 46, tone: "lamp" },
  { x: 1085, y: 250, r: 260, tone: "sky" },
  { x: 330, y: 300, r: 200, tone: "sky" },
];

/** Chimeneas que echan humo: x, y de la boca. */
export const CHIMNEYS: [number, number][] = [[1001, 122]];

/** Etapas de nieve acumulada que genera `scripts/generate-villa-snow.py`. */
export const SNOW_STAGES = 3;

/**
 * Capas de nieve de una pieza, de fina a gruesa. Son más altas que la imagen
 * (la nieve sobresale por arriba), con el mismo ancho: se anclan abajo.
 */
export function snowLayers(src: string) {
  const name = src.slice(src.lastIndexOf("/") + 1).replace(/\.webp$/, "");
  return Array.from({ length: SNOW_STAGES }, (_, i) => `${V}nieve/${name}-${i + 1}.webp`);
}

/** Posición CSS (en %) de una pieza dentro del lienzo. */
export function box(x: number, y: number, w: number) {
  return {
    left: `${((x - w / 2) / WORLD.width) * 100}%`,
    bottom: `${((WORLD.height - y) / WORLD.height) * 100}%`,
    width: `${(w / WORLD.width) * 100}%`,
  };
}
