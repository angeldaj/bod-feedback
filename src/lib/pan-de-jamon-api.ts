// La Bodega — cliente de la tienda de pan de jamón (la-bodega-api, spec 184,
// `/storefront/ham-bread*`). Zonas y datos de pago salen de `pedidos-api`.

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

export function createHamBreadOrder(input: HamBreadOrderInput): Promise<CreatedOrder> {
  return request<CreatedOrder>("/storefront/ham-bread/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}
