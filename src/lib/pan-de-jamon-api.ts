// La Bodega — cliente de la tienda de pan de jamón (la-bodega-api, spec 184,
// `/storefront/ham-bread*`; enlace público y estado del pago, spec 193). Zonas y
// datos de pago salen de `pedidos-api`.

import { request, type CreatedOrder, type OrderInput, type Product, type Store } from "@/lib/pedidos-api";

export type HamBreadHome = {
  /** Se están recibiendo pedidos. */
  open: boolean;
  /** Fechas de entrega que se pueden elegir, `AAAA-MM-DD`. */
  dates: string[];
  stores: Store[];
};

export type HamBreadOrderInput = OrderInput & {
  scheduledDate: string;
  paymentReference: string;
  payerBank: string;
  payerPhone?: string;
  /** Cédula del cliente (la-bodega-api spec 191). */
  customerIdType: "V" | "E";
  customerIdNumber: string;
};

export function fetchHamBreadHome(): Promise<HamBreadHome> {
  return request<HamBreadHome>("/storefront/ham-bread", { cache: "no-store" });
}

type ApiProduct = { id: string; name: string; description: string; priceUsd: number; imageUrl: string | null; soldOut: boolean };

export async function fetchHamBreadProducts(storeId: string): Promise<Product[]> {
  const catalog = await request<{ products: ApiProduct[] }>(`/storefront/ham-bread/stores/${storeId}/catalog`);
  return catalog.products.map((p) => ({
    id: p.id,
    // La lista es única: no hay categorías.
    categoryId: "",
    name: p.name,
    description: p.description,
    price: p.priceUsd,
    image: p.imageUrl ?? "",
    soldOut: p.soldOut,
  }));
}

/** Spec 193 de la-bodega-api: el pedido creado trae su enlace público. */
export type HamBreadCreatedOrder = CreatedOrder & {
  /** Token del enlace público; con él se consulta el estado del pago. */
  token: string;
  /** Enlace público del pedido; `null` si el servidor no tiene la URL de la tienda. */
  orderUrl: string | null;
  /** El pago ya quedó verificado al crear el pedido. */
  paymentVerified: boolean;
  /** Spec 194: el pedido quedó a nombre del socio de Bodega Club con sesión. */
  ownedByMember: boolean;
};

/** `searching`: no ha llegado el aviso del banco; `in_review`: lo revisará una persona. */
export type HamBreadPaymentState = "searching" | "in_review" | "verified";

/** Estado público de un pedido (spec 193). Sin cédula, teléfono ni montos. */
export type PublicHamBreadOrder = {
  code: string;
  firstName: string;
  mode: "delivery" | "pickup";
  storeName: string;
  storeAddress: string;
  zoneName: string | null;
  scheduledDate: string | null;
  items: { name: string; quantity: number }[];
  payment: HamBreadPaymentState;
  /** En delivery, `ready` = pagado. */
  status: "awaiting_payment" | "ready" | "picked_up" | "cancelled";
  /** Solo retiro con el pago verificado y sin retirar. */
  qr: { url: string; code: string | null } | null;
  pickedUpAt: string | null;
  /** Spec 194: ya es de un socio de Bodega Club. */
  ownedByMember: boolean;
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

// ---------------------------------------------------------------------------
// Pan de jamón en Bodega Club (la-bodega-api spec 194). Exigen la sesión del
// socio: se llaman con `authedRequest` para que renueve el token si vence.
// ---------------------------------------------------------------------------

function bearer(accessToken?: string | null): Record<string, string> {
  return accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
}

/** `payment_review`: pago aún sin verificar; `delivered`: entregado o retirado. */
export type MemberHamBreadStatus =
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
  items: { name: string; quantity: number }[];
  totalUsd: number;
  totalBs: number;
  customerName: string | null;
  address: string | null;
  /** Tiene pase de retiro activo en la Wallet. */
  hasPass: boolean;
  createdAt: string;
  pickedUpAt: string | null;
};

export type MemberPickupPass = {
  orderId: string;
  code: string;
  storeName: string;
  storeAddress: string;
  scheduledDate: string | null;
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
