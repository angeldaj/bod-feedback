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
};

export function fetchHamBreadOrder(token: string): Promise<PublicHamBreadOrder> {
  return request<PublicHamBreadOrder>(`/storefront/ham-bread/orders/${encodeURIComponent(token)}`, { cache: "no-store" });
}

export function createHamBreadOrder(input: HamBreadOrderInput): Promise<HamBreadCreatedOrder> {
  return request<HamBreadCreatedOrder>("/storefront/ham-bread/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}
