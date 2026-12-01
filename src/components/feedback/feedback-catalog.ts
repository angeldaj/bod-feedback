// La Bodega — vocabulario del feedback v2 (encuesta + queja).
//
// Las CLAVES son espejo exacto de `bodega-api/src/feedback/domain/catalog.ts`
// (spec 074): al backend viajan claves, nunca etiquetas. Las etiquetas en
// español viven aquí porque la landing tiene su propio copy (p. ej. los
// aspectos cambian de nombre según el canal). Si el backend agrega o renombra
// una clave, se toca este archivo y `src/lib/feedback-api.ts`.

// ---- Canal y momento de la visita -----------------------------------------

export const CHANNELS = ["dine_in", "bakery", "takeaway", "delivery"] as const;
export type Channel = (typeof CHANNELS)[number];

export const CHANNEL_LABELS: Record<Channel, string> = {
  dine_in: "Comí en el local",
  bakery: "Panadería / mostrador",
  takeaway: "Para llevar",
  delivery: "Delivery",
};

export const MOMENTS = ["breakfast", "lunch", "dinner"] as const;
export type Moment = (typeof MOMENTS)[number];

export const MOMENT_LABELS: Record<Moment, string> = {
  breakfast: "Desayuno",
  lunch: "Almuerzo",
  dinner: "Cena",
};

// ---- Aspectos por canal (paso 3 de la encuesta) ---------------------------

export const ASPECT_KEYS = [
  "food",
  "service",
  "ambiance",
  "waitTime",
  "packaging",
  "punctuality",
  "courier",
] as const;
export type AspectKey = (typeof ASPECT_KEYS)[number];

export type AspectDef = { key: AspectKey; label: string; hint: string };

/** Mismo orden y mismas claves que `ASPECTS_BY_CHANNEL` del backend. */
export const ASPECTS_BY_CHANNEL: Record<Channel, AspectDef[]> = {
  dine_in: [
    { key: "food", label: "La comida", hint: "Sabor, punto, temperatura" },
    { key: "service", label: "El servicio", hint: "Atención y trato del equipo" },
    { key: "ambiance", label: "El ambiente", hint: "Música, luz, limpieza" },
    { key: "waitTime", label: "El tiempo de espera", hint: "Desde que pediste hasta que llegó a la mesa" },
  ],
  bakery: [
    { key: "food", label: "El producto", hint: "Frescura y sabor" },
    { key: "service", label: "La atención", hint: "El trato en el mostrador" },
    { key: "waitTime", label: "La rapidez en caja", hint: "Cuánto esperaste para pagar" },
  ],
  takeaway: [
    { key: "food", label: "La comida", hint: "Sabor y cómo llegó a tus manos" },
    { key: "service", label: "La atención", hint: "El trato al pedir y al entregarte" },
    { key: "waitTime", label: "La rapidez", hint: "Cuánto tardó tu pedido" },
    { key: "packaging", label: "El empaque", hint: "Completo, bien cerrado, sin derrames" },
  ],
  delivery: [
    { key: "food", label: "La comida", hint: "Sabor y temperatura al llegar" },
    { key: "packaging", label: "El empaque", hint: "Completo, bien cerrado, sin derrames" },
    { key: "punctuality", label: "La puntualidad", hint: "Si llegó a la hora que te dijimos" },
    { key: "courier", label: "El repartidor", hint: "Trato y cuidado en la entrega" },
  ],
};

// ---- Temas: lo mejor / lo mejorable (paso 4 de la encuesta) ----------------

export const TOPICS = [
  "flavor",
  "service",
  "speed",
  "fair_price",
  "cleanliness",
  "ambiance",
] as const;
export type Topic = (typeof TOPICS)[number];

export const TOPIC_LABELS: Record<Topic, string> = {
  flavor: "Sabor",
  service: "Atención",
  speed: "Rapidez",
  fair_price: "Precio justo",
  cleanliness: "Limpieza",
  ambiance: "Ambiente",
};

// ---- Catálogo de la queja --------------------------------------------------

export type IncidentCategory = string;
export type IncidentPriority = "urgent" | "high" | "medium";
export type IncidentCatalogGroup = {
  key: string;
  priority?: IncidentPriority;
  label: string;
  categories: { key: string; label: string; priority: IncidentPriority; active: boolean }[];
};

// ---- WhatsApp venezolano ---------------------------------------------------

/** Operadoras móviles aceptadas (mismo criterio que `ve-phone.ts` del backend). */
export const VE_MOBILE_OPERATORS = ["412", "414", "416", "422", "424", "426"];

/**
 * Reduce lo que escribió la persona a los 10 dígitos nacionales (`4141234567`).
 * Acepta `0414…`, `58414…`, `+58 414-…`. Devuelve lo que haya (puede estar
 * incompleto) para que el campo lo muestre formateado mientras se escribe.
 */
export function nationalDigits(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("58") && digits.length > 10) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return digits.slice(0, 10);
}

/** `4141234567` → `414 123 4567` (formato visible del campo). */
export function formatNational(digits: string): string {
  const d = digits.slice(0, 10);
  return [d.slice(0, 3), d.slice(3, 6), d.slice(6)].filter(Boolean).join(" ");
}

/** E.164 (`+584141234567`) o `null` si no es un móvil venezolano válido. */
export function toE164(digits: string): string | null {
  if (digits.length !== 10) return null;
  if (!VE_MOBILE_OPERATORS.includes(digits.slice(0, 3))) return null;
  return `+58${digits}`;
}
