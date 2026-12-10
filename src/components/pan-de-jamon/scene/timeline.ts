// Guion del loop navideño: una función pura del segundo del loop al estado de
// cada pieza. Sin estado ni reloj propio, así cualquier instante se puede
// dibujar por sí solo (y probar).

/** Duración del loop completo, en segundos. */
export const LOOP = 10;

/** Instante en que todo está puesto: el cuadro fijo de "reducir movimiento". */
export const STATIC_TIME = 6.5;

export const RIBBON = { start: 0.3, end: 2.3 } as const;
export const LIGHTS = { start: 2.0, stagger: 0.05 } as const;
export const ORNAMENTS = { start: 2.6, stagger: 0.09 } as const;
export const CANES = { start: 3.3, stagger: 0.18 } as const;
export const BREADS = { start: 4.0, stagger: 0.28, fall: 0.85 } as const;
/** Todo se recoge entre estos dos segundos y el árbol queda solo hasta el final. */
export const EXIT = { start: 8.4, end: 9.3 } as const;

const POP = 0.45;

export function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

export function easeInOutCubic(x: number): number {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

/** Crece pasándose un poco y vuelve: el "pop" de los adornos. */
export function easeOutBack(x: number, overshoot = 1.9): number {
  const t = clamp01(x);
  const c3 = overshoot + 1;
  return 1 + c3 * (t - 1) ** 3 + overshoot * (t - 1) ** 2;
}

/** Caída con dos rebotes cortos. */
export function easeOutBounce(x: number): number {
  const t = clamp01(x);
  const n = 7.5625;
  const d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) {
    const u = t - 1.5 / d;
    return n * u * u + 0.75;
  }
  if (t < 2.5 / d) {
    const u = t - 2.25 / d;
    return n * u * u + 0.9375;
  }
  const u = t - 2.625 / d;
  return n * u * u + 0.984375;
}

/** Segundo dentro del loop para un tiempo transcurrido cualquiera. */
export function loopTime(elapsed: number): number {
  const t = elapsed % LOOP;
  return t < 0 ? t + LOOP : t;
}

/** 1 mientras todo está puesto; baja a 0 durante la salida. */
export function presence(t: number): number {
  if (t < EXIT.start) return 1;
  return 1 - easeInOutCubic((t - EXIT.start) / (EXIT.end - EXIT.start));
}

/** Cuánto de la cinta está dibujado (0–1): sube por el árbol y se recoge al salir. */
export function ribbonProgress(t: number): number {
  return easeInOutCubic((t - RIBBON.start) / (RIBBON.end - RIBBON.start)) * presence(t);
}

/** Escala de la pieza `index` de un grupo que aparece con pop escalonado. */
export function popScale(t: number, group: { start: number; stagger: number }, index: number): number {
  const local = (t - group.start - index * group.stagger) / POP;
  if (local <= 0) return 0;
  return easeOutBack(local) * presence(t);
}

/**
 * Pan `index` cayendo a la base: altura sobre su lugar (0 = apoyado) y escala.
 * Antes de su turno está arriba y oculto.
 */
export function breadDrop(t: number, index: number, height = 3.2): { lift: number; scale: number } {
  const local = (t - BREADS.start - index * BREADS.stagger) / BREADS.fall;
  if (local <= 0) return { lift: height, scale: 0 };
  const fall = easeOutBounce(local);
  return { lift: (1 - fall) * height, scale: Math.min(1, local * 4) * presence(t) };
}

/** Brillo intermitente de la luz `index` (0.55–1), desfasado entre luces. */
export function twinkle(elapsed: number, index: number): number {
  return 0.775 + 0.225 * Math.sin(elapsed * 3.1 + index * 1.7);
}
