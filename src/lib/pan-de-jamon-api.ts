// La Bodega — cliente de la tienda de pan de jamón (la-bodega-api, spec 184,
// `/storefront/ham-bread*`; enlace público y estado del pago, spec 193). Zonas y
// datos de pago salen de `pedidos-api`.

import { request, type CreatedOrder, type OrderInput, type PaymentAccount, type Product, type Store } from "@/lib/pedidos-api";
import { breadDescription } from "@/components/pan-de-jamon/bread-images";

export type HamBreadHome = {
  /** Se están recibiendo pedidos. */
  open: boolean;
  /** Fechas de entrega que se pueden elegir, `AAAA-MM-DD`. */
  dates: string[];
  stores: Store[];
  /** Hoy en Caracas, `AAAA-MM-DD` (spec 196). */
  today: string;
  /** Todavía se puede pedir para hoy, si queda pan. */
  sameDayOpen: boolean;
  /** Horas en punto que se ofrecen, ambas inclusive. */
  pickupHours: { first: number; last: number };
  /** Días en que se retira solo en `peakPickupStoreId`. */
  peakDates: string[];
  peakPickupStoreId: string | null;
};

/** El pedido se aparta sin pago (spec 196): se registra con `reportHamBreadPayment`. */
export type HamBreadOrderInput = Omit<OrderInput, "paymentReference"> & {
  scheduledDate: string;
  /** Hora en punto; obligatoria salvo con `asap` (spec 209). */
  scheduledHour?: number;
  /** «Lo antes posible», solo para hoy. */
  asap?: boolean;
  /** Cédula del cliente (la-bodega-api spec 191). */
  customerIdType: "V" | "E";
  customerIdNumber: string;
};

export function fetchHamBreadHome(): Promise<HamBreadHome> {
  return request<HamBreadHome>("/storefront/ham-bread", { cache: "no-store" });
}

type ApiProduct = { id: string; name: string; description: string; priceUsd: number; imageUrl: string | null; soldOut: boolean; availableForSlot: number | null; madeToOrder?: boolean };

/** Cuándo se entrega: una hora en punto o «lo antes posible» (la-bodega-api spec 209). */
export type HamBreadSlot = { date: string; hour: number | null; asap: boolean };

/** Lo disponible es de ese local para retiro, o de todos para delivery (la-bodega-api spec 199), y depende de la entrega (spec 209). */
export async function fetchHamBreadProducts(storeId: string, mode: "delivery" | "pickup", slot: HamBreadSlot): Promise<Product[]> {
  const query = new URLSearchParams({ mode, date: slot.date });
  if (!slot.asap && slot.hour !== null) query.set("hour", String(slot.hour));
  const catalog = await request<{ products: ApiProduct[] }>(`/storefront/ham-bread/stores/${storeId}/catalog?${query}`, {
    cache: "no-store",
  });
  return catalog.products.map((p) => ({
    id: p.id,
    // La lista es única: no hay categorías.
    categoryId: "",
    name: p.name,
    description: breadDescription(p.name, p.description),
    price: p.priceUsd,
    image: p.imageUrl ?? "",
    soldOut: p.soldOut,
    available: p.availableForSlot,
    // Con la API anterior no viene.
    madeToOrder: p.madeToOrder ?? false,
  }));
}

export type HamBreadSlots = {
  /** Hay pan ya hecho para todo el carrito. */
  asap: boolean;
  /** `full`: el pedido no cabe en esa hora; `past`: ya no da tiempo. */
  hours: { hour: number; status: "open" | "full" | "past" }[];
};

export type HamBreadSlotsInput = {
  date: string;
  storeId: string;
  mode: "delivery" | "pickup";
  items: { productId: string; quantity: number }[];
};

/** A qué horas se puede entregar un carrito, que puede estar vacío (la-bodega-api spec 209). */
export function fetchHamBreadSlots(input: HamBreadSlotsInput): Promise<HamBreadSlots> {
  return request<HamBreadSlots>("/storefront/ham-bread/slots", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

/** Spec 193 de la-bodega-api: el pedido creado trae su enlace público. */
export type HamBreadCreatedOrder = CreatedOrder & {
  /** Token del enlace público; con él se consulta el estado del pago. */
  token: string;
  /** Enlace público del pedido; `null` si el servidor no tiene la URL de la tienda. */
  orderUrl: string | null;
  /** Hasta cuándo se puede registrar el pago (spec 196). */
  paymentExpiresAt: string | null;
  /** Hora del servidor, para la cuenta regresiva. */
  serverTime: string;
  /** Cuenta a la que se paga. */
  payment: PaymentAccount | null;
  /** Spec 194: el pedido quedó a nombre del socio de Bodega Club con sesión. */
  ownedByMember: boolean;
};

/** `unreported`: falta que lo registre; `searching`: no ha llegado el aviso del banco; `in_review`: lo revisará una persona. */
export type HamBreadPaymentState = "unreported" | "searching" | "in_review" | "verified";

export type HamBreadStepKey =
  | "received"
  | "payment_reported"
  | "payment_verified"
  | "preparing"
  | "ready_for_pickup"
  | "out_for_delivery"
  | "picked_up"
  | "delivered";

/** Recorrido del pedido, paso a paso (la-bodega-api spec 198). */
export type HamBreadTimeline = {
  /** `at` es `null` en los pendientes y en un paso que se saltó. */
  steps: { key: HamBreadStepKey; label: string; state: "done" | "current" | "pending"; at: string | null }[];
  /** Solo si se canceló o venció. */
  closing: { kind: "cancelled" | "expired"; label: string; at: string | null } | null;
};

/** Estado público de un pedido (spec 193). Sin cédula, teléfono ni montos. */
export type PublicHamBreadOrder = {
  code: string;
  firstName: string;
  mode: "delivery" | "pickup";
  storeName: string;
  storeAddress: string;
  zoneName: string | null;
  scheduledDate: string | null;
  /** Hora en punto; `null` en pedidos viejos (spec 196). */
  scheduledHour: number | null;
  /** «Lo antes posible» (spec 209). */
  asap?: boolean;
  items: { name: string; quantity: number }[];
  payment: HamBreadPaymentState;
  /** Todavía puede corregir los datos de su pago, una vez. Falta si el servidor es anterior a la spec 206. */
  canCorrectPayment?: boolean;
  /** En delivery, `ready` = pagado. */
  status: "awaiting_payment" | "ready" | "picked_up" | "cancelled" | "expired";
  /** Solo retiro con el pago verificado y sin retirar. */
  qr: { url: string; code: string | null } | null;
  pickedUpAt: string | null;
  /** Spec 194: ya es de un socio de Bodega Club. */
  ownedByMember: boolean;
  /** Plazo para registrar el pago; `null` si ya no corre (spec 196). */
  paymentExpiresAt: string | null;
  serverTime: string;
  /** Qué pagar y dónde; solo mientras se puede pagar. */
  checkout: { totalUsd: number; totalBs: number; account: PaymentAccount | null } | null;
  /** Falta si el servidor es anterior a la spec 198. */
  timeline?: HamBreadTimeline;
  /** Pasar el retiro a delivery (spec 209); `null` si no se puede. */
  deliveryUpgrade?: HamBreadDeliveryUpgrade | null;
};

/** Que le lleven un pedido que iba a retirar, pagando la zona (la-bodega-api spec 209). */
export type HamBreadDeliveryUpgrade = {
  /** `offer`: puede pedirlo; `verified`: el pedido ya es delivery. */
  state: "offer" | "awaiting_payment" | "searching" | "in_review" | "verified";
  zones: { id: string; name: string; priceUsd: number }[];
  /** Otras horas de su mismo día. */
  hours: HamBreadSlots["hours"];
  /** Puede dejar la hora que tenía; si no, elige otra. */
  keepsHour: boolean;
  /** Lo que ya dejó puesto el personal, o el cliente. */
  zoneId: string | null;
  zoneName: string | null;
  address: string | null;
  /** Hora nueva; `null` si conserva la suya. */
  scheduledHour: number | null;
  /** Solo mientras se puede pagar. */
  checkout: { totalUsd: number; totalBs: number; account: PaymentAccount | null } | null;
  paymentExpiresAt: string | null;
  canCorrectPayment: boolean;
};

export function fetchHamBreadOrder(token: string): Promise<PublicHamBreadOrder> {
  return request<PublicHamBreadOrder>(`/storefront/ham-bread/orders/${encodeURIComponent(token)}`, { cache: "no-store" });
}

/**
 * Con `accessToken` (socio de Bodega Club, spec 194) el pedido queda a su
 * nombre; si el token venció, se crea como invitado y `ownedByMember` llega en
 * `false` (la tienda lo reclama después con la sesión renovada).
 */
export function createHamBreadOrder(input: HamBreadOrderInput, accessToken?: string | null): Promise<HamBreadCreatedOrder> {
  return request<HamBreadCreatedOrder>("/storefront/ham-bread/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...bearer(accessToken) },
    body: JSON.stringify(input),
  });
}

/** El pago del pedido, o el de su delivery cuando iba a retirarlo (spec 209). */
export type PaymentTarget = "order" | "delivery";

const paymentPath = (token: string, target: PaymentTarget) =>
  `/storefront/ham-bread/orders/${encodeURIComponent(token)}${target === "delivery" ? "/delivery" : ""}/payment`;

/** Confirma a dónde y a qué hora: fija el monto y empiezan los 15 minutos (spec 209). */
export function confirmHamBreadDelivery(
  token: string,
  input: { zoneId: string; address: string; scheduledHour?: number },
): Promise<PublicHamBreadOrder> {
  return request<PublicHamBreadOrder>(`/storefront/ham-bread/orders/${encodeURIComponent(token)}/delivery`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

/** Suelta un cambio a delivery sin pagar: el pedido sigue siendo de retiro. */
export function discardHamBreadDelivery(token: string): Promise<PublicHamBreadOrder> {
  return request<PublicHamBreadOrder>(`/storefront/ham-bread/orders/${encodeURIComponent(token)}/delivery/discard`, { method: "POST" });
}

/** Registra el pago móvil de un pedido apartado (spec 196). Repetir la misma referencia no falla. */
export function reportHamBreadPayment(
  token: string,
  input: { paymentReference: string; payerBank: string; payerPhone?: string },
  target: PaymentTarget = "order",
): Promise<PublicHamBreadOrder> {
  return request<PublicHamBreadOrder>(paymentPath(token, target), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

/** Corrige una vez los datos del pago (spec 206). Con `PAYMENT_NOT_CORRECTABLE` ya no se puede. */
export function correctHamBreadPayment(
  token: string,
  input: { paymentReference: string; payerBank: string; payerPhone?: string },
  target: PaymentTarget = "order",
): Promise<PublicHamBreadOrder> {
  return request<PublicHamBreadOrder>(`${paymentPath(token, target)}/correction`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

/** Suelta un pedido apartado que no se ha pagado. */
export function discardHamBreadOrder(token: string): Promise<void> {
  return request<void>(`/storefront/ham-bread/orders/${encodeURIComponent(token)}/discard`, { method: "POST" });
}

// ---------------------------------------------------------------------------
// Pan de jamón en Bodega Club (la-bodega-api spec 194). Exigen la sesión del
// socio: se llaman con `authedRequest` para que renueve el token si vence.
// ---------------------------------------------------------------------------

function bearer(accessToken?: string | null): Record<string, string> {
  return accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
}

/** `awaiting_payment`: falta registrar el pago; `payment_review`: pago aún sin verificar; `delivered`: entregado o retirado. */
export type MemberHamBreadStatus =
  | "awaiting_payment"
  | "payment_review"
  | "payment_verified"
  | "preparing"
  | "dispatched"
  | "delivered"
  | "cancelled";

export type MemberHamBreadOrder = {
  id: string;
  code: string;
  /** `owner`: suyo; `cedula`: hecho sin cuenta con su cédula (sin contacto, pago ni pase). */
  ownership: "owner" | "cedula";
  status: MemberHamBreadStatus;
  mode: "delivery" | "pickup";
  storeName: string;
  zoneName: string | null;
  scheduledDate: string | null;
  scheduledHour: number | null;
  /** «Lo antes posible» (spec 209). */
  asap?: boolean;
  items: { name: string; quantity: number }[];
  totalUsd: number;
  totalBs: number;
  customerName: string | null;
  address: string | null;
  /** Tiene pase de retiro activo en la Wallet. */
  hasPass: boolean;
  /** Plazo y enlace para terminar de pagar; solo en `awaiting_payment`. */
  paymentExpiresAt: string | null;
  payUrl: string | null;
  createdAt: string;
  pickedUpAt: string | null;
  /** Falta si el servidor es anterior a la spec 198. */
  timeline?: HamBreadTimeline;
};

export type MemberPickupPass = {
  orderId: string;
  code: string;
  storeName: string;
  storeAddress: string;
  scheduledDate: string | null;
  scheduledHour: number | null;
  /** «Lo antes posible» (spec 209). */
  asap?: boolean;
  items: { name: string; quantity: number }[];
  /** Lo que codifica el QR; `null` si ya se retiró. */
  qrUrl: string | null;
  /** `K7MP-4QXD`; `null` si ya se retiró. */
  pickupCode: string | null;
  status: "ready" | "picked_up";
  pickedUpAt: string | null;
};

export function fetchMyHamBreadOrders(accessToken: string): Promise<MemberHamBreadOrder[]> {
  return request<MemberHamBreadOrder[]>("/storefront/ham-bread/me/orders", {
    cache: "no-store",
    headers: bearer(accessToken),
  });
}

export function fetchMyPickupPasses(accessToken: string): Promise<MemberPickupPass[]> {
  return request<MemberPickupPass[]>("/storefront/ham-bread/me/passes", {
    cache: "no-store",
    headers: bearer(accessToken),
  });
}

/** Guarda en la cuenta del socio un pedido hecho como invitado (con su enlace). */
export function claimHamBreadOrder(token: string, accessToken: string): Promise<MemberHamBreadOrder> {
  return request<MemberHamBreadOrder>(`/storefront/ham-bread/orders/${encodeURIComponent(token)}/claim`, {
    method: "POST",
    headers: bearer(accessToken),
  });
}
