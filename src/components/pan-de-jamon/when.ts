/** Cuándo se quiere el pedido (la-bodega-api spec 196), sin React. */

import type { HamBreadHome } from "@/lib/pan-de-jamon-api";
import type { Product, Store } from "@/lib/pedidos-api";

export type When = {
  kind: "today" | "later" | null;
  /** `AAAA-MM-DD` y hora en punto; solo valen para otro día. */
  date: string;
  hour: number | null;
};

export const INITIAL_WHEN: When = { kind: null, date: "", hour: null };

const longDate = new Intl.DateTimeFormat("es-VE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/** `2026-12-24` → «jueves, 24 de diciembre». */
export const formatDeliveryDate = (iso: string) => longDate.format(new Date(`${iso}T00:00:00Z`));

/** `17` → «5 p. m.». */
export const formatHour = (hour: number) => `${hour % 12 === 0 ? 12 : hour % 12} ${hour < 12 ? "a. m." : "p. m."}`;

/** «jueves, 24 de diciembre a las 5 p. m.»; para hoy y los pedidos viejos, sin hora. */
export function formatDeliverySlot(iso: string, hour: number | null): string {
  const date = formatDeliveryDate(iso);
  if (hour === null) return date;
  return `${date} ${hour % 12 === 1 ? "a la" : "a las"} ${formatHour(hour)}`;
}

/** Fecha y hora que se mandan al crear el pedido; `null` si falta elegir. */
export function slotOf(when: When, home: Pick<HamBreadHome, "today">): { date: string; hour: number | null } | null {
  if (when.kind === "today") return { date: home.today, hour: null };
  if (when.kind === "later" && when.date && when.hour !== null) return { date: when.date, hour: when.hour };
  return null;
}

export const laterDates = (home: Pick<HamBreadHome, "dates" | "today">) => home.dates.filter((date) => date !== home.today);

export function offeredHours({ pickupHours: { first, last } }: Pick<HamBreadHome, "pickupHours">): number[] {
  return Array.from({ length: Math.max(0, last - first + 1) }, (_, i) => first + i);
}

/** En día pico se retira solo en un local; si no, en cualquiera con retiro. */
export function pickupStoresFor(
  home: Pick<HamBreadHome, "stores" | "peakDates" | "peakPickupStoreId">,
  date: string | null,
): { stores: Store[]; peak: boolean } {
  const stores = home.stores.filter((store) => store.pickupEnabled);
  const peak = date !== null && home.peakPickupStoreId !== null && home.peakDates.includes(date);
  return { stores: peak ? stores.filter((store) => store.id === home.peakPickupStoreId) : stores, peak };
}

const soldOutToday = (products: readonly Product[]) => products.length > 0 && products.every((product) => maxForToday(product) === 0);

/**
 * Por qué no se puede pedir para hoy; `null` si se puede o aún no se sabe. Con
 * retiro, `products` es solo lo de un local: ver `pickupSoldOutToday`.
 */
export function todayBlockedReason(
  home: Pick<HamBreadHome, "sameDayOpen">,
  products: readonly Product[],
  mode: "delivery" | "retiro",
): string | null {
  if (!home.sameDayOpen) return "Ya no recibimos pedidos para hoy.";
  return mode === "delivery" && soldOutToday(products) ? "Por hoy se agotó el pan." : null;
}

/** El local elegido ya no tiene pan para hoy, pero puede haber en otro o por delivery. */
export function pickupSoldOutToday(products: readonly Product[], storeName: string, canDeliver: boolean): string | null {
  if (!soldOutToday(products)) return null;
  return `En ${storeName} se agotó el pan por hoy. Elige otro local${canDeliver ? ", delivery" : ""} u otro día.`;
}

/** ¿Alcanza para hoy todo lo del carrito? */
export function coversToday(items: readonly { productId: string; quantity: number }[], products: readonly Product[]): boolean {
  const units = new Map<string, number>();
  for (const { productId, quantity } of items) units.set(productId, (units.get(productId) ?? 0) + quantity);
  return [...units].every(([id, quantity]) => {
    const product = products.find((p) => p.id === id);
    return product !== undefined && quantity <= maxForToday(product);
  });
}

export const maxForToday = (product: Product) => (product.soldOut ? 0 : Math.max(0, product.availableToday ?? 0));
