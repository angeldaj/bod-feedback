/** Cuándo se quiere el pedido (la-bodega-api spec 196), sin React. */

import type { HamBreadHome, HamBreadSlot, HamBreadSlots } from "@/lib/pan-de-jamon-api";
import type { Product, Store } from "@/lib/pedidos-api";

export type When = {
  kind: "today" | "later" | null;
  /** `AAAA-MM-DD`; solo vale para otro día. */
  date: string;
  hour: number | null;
  /** «Lo antes posible»; solo vale para hoy. */
  asap: boolean;
};

export const INITIAL_WHEN: When = { kind: null, date: "", hour: null, asap: false };

const longDate = new Intl.DateTimeFormat("es-VE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/** `2026-12-24` → «jueves, 24 de diciembre». */
export const formatDeliveryDate = (iso: string) => longDate.format(new Date(`${iso}T00:00:00Z`));

/** `17` → «5 p. m.». */
export const formatHour = (hour: number) => `${hour % 12 === 0 ? 12 : hour % 12} ${hour < 12 ? "a. m." : "p. m."}`;

/** «a las 5 p. m.», «a la 1 p. m.». */
export const atHour = (hour: number) => `${hour % 12 === 1 ? "a la" : "a las"} ${formatHour(hour)}`;

/** «jueves, 24 de diciembre a las 5 p. m.», o «…, lo antes posible»; los pedidos viejos, sin hora. */
export function formatDeliverySlot(iso: string, hour: number | null, asap = false): string {
  const date = formatDeliveryDate(iso);
  if (asap) return `${date}, lo antes posible`;
  return hour === null ? date : `${date} ${atHour(hour)}`;
}

/** Día elegido; `null` si falta. */
export function dateOf(when: When, home: Pick<HamBreadHome, "today">): string | null {
  return (when.kind === "today" ? home.today : when.kind === "later" && when.date) || null;
}

/** Fecha y hora que se mandan al crear el pedido; `null` si falta elegir. */
export function slotOf(when: When, home: Pick<HamBreadHome, "today">): HamBreadSlot | null {
  const date = dateOf(when, home);
  if (!date) return null;
  if (when.kind === "today" && when.asap) return { date, hour: null, asap: true };
  return when.hour === null ? null : { date, hour: when.hour, asap: false };
}

export const laterDates = (home: Pick<HamBreadHome, "dates" | "today">) => home.dates.filter((date) => date !== home.today);

/** En día pico se retira solo en un local; si no, en cualquiera con retiro. */
export function pickupStoresFor(
  home: Pick<HamBreadHome, "stores" | "peakDates" | "peakPickupStoreId">,
  date: string | null,
): { stores: Store[]; peak: boolean } {
  const stores = home.stores.filter((store) => store.pickupEnabled);
  const peak = date !== null && home.peakPickupStoreId !== null && home.peakDates.includes(date);
  return { stores: peak ? stores.filter((store) => store.id === home.peakPickupStoreId) : stores, peak };
}

/** Por qué no se puede pedir para hoy; `null` si se puede. */
export const todayBlockedReason = (home: Pick<HamBreadHome, "sameDayOpen">): string | null =>
  home.sameDayOpen ? null : "Ya no recibimos pedidos para hoy.";

/** ¿Se puede entregar el carrito cuando se eligió? */
export function slotIsOpen(slots: HamBreadSlots, slot: HamBreadSlot): boolean {
  if (slot.asap) return slots.asap;
  return slots.hours.some(({ hour, status }) => hour === slot.hour && status === "open");
}

/** Ni ahora ni en ninguna hora de ese día. */
export const nothingOpen = (slots: HamBreadSlots) => !slots.asap && slots.hours.every(({ status }) => status !== "open");

/** Por qué ya no sirve la entrega elegida. */
export function slotProblem(slot: HamBreadSlot): string {
  if (slot.asap || slot.hour === null) return "Ahora mismo no podemos entregar todo tu pedido. Elige una hora.";
  return `Tu pedido ya no cabe ${atHour(slot.hour)} Elige otra hora.`;
}

/** Lo disponible cambia entre ahora, más tarde hoy y otro día, no de una hora a otra. */
export function availabilityKey(slot: HamBreadSlot, today: string): "ahora" | "hoy" | "otro" {
  if (slot.date !== today) return "otro";
  return slot.asap ? "ahora" : "hoy";
}

/** ¿Alcanza para la entrega elegida todo lo del carrito? */
export function coversCart(items: readonly { productId: string; quantity: number }[], products: readonly Product[]): boolean {
  const units = new Map<string, number>();
  for (const { productId, quantity } of items) units.set(productId, (units.get(productId) ?? 0) + quantity);
  return [...units].every(([id, quantity]) => {
    const product = products.find((p) => p.id === id);
    return product !== undefined && quantity <= maxFor(product);
  });
}

/**
 * Próxima fecha para la que se puede encargar un pan «Solo por encargo» que hoy no
 * hay (la-bodega-api spec 212). Uno marcado «Agotado» a mano no se encarga.
 */
export function orderFromDate(
  product: Pick<Product, "soldOut" | "available" | "madeToOrder">,
  slot: HamBreadSlot | null,
  home: Pick<HamBreadHome, "dates" | "today">,
): string | null {
  if (!product.madeToOrder || product.soldOut || slot?.date !== home.today || maxFor(product) > 0) return null;
  return laterDates(home)[0] ?? null;
}

/** «para mañana» o «para el jueves, 24 de diciembre». */
export function forDate(date: string, today: string): string {
  const tomorrow = new Date(Date.parse(`${today}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  return date === tomorrow ? "para mañana" : `para el ${formatDeliveryDate(date)}`;
}

/** Cuántos se pueden pedir; sin tope, `Infinity`. */
export function maxFor(product: Pick<Product, "soldOut" | "available">): number {
  if (product.soldOut) return 0;
  return product.available == null ? Infinity : Math.max(0, product.available);
}
