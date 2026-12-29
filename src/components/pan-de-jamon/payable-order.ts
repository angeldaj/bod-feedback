/** Pedido apartado que todavía se puede pagar (la-bodega-api spec 196). */

import type { HamBreadCreatedOrder, PublicHamBreadOrder } from "@/lib/pan-de-jamon-api";
import type { PaymentAccount } from "@/lib/pedidos-api";
import type { OrderSummary } from "@/components/pedidos/format";
import { clockOffset } from "./countdown";
import type { ReportedPayment } from "./reported-payment";
import { formatDeliverySlot } from "./when";

export type PayableOrder = {
  token: string;
  code: string;
  /** «Retiro en Bodega 2 · jueves, 24 de diciembre a las 5 p. m.». */
  delivery: string;
  items: { name: string; quantity: number }[];
  totalUsd: number;
  totalBs: number;
  account: PaymentAccount | null;
  expiresAt: string;
  /** Diferencia con el reloj del servidor. */
  offsetMs: number;
};

type Delivery = Pick<PublicHamBreadOrder, "mode" | "storeName" | "zoneName" | "scheduledDate" | "scheduledHour" | "asap">;

function deliveryText({ mode, storeName, zoneName, scheduledDate, scheduledHour, asap }: Delivery): string {
  const where = mode === "pickup" ? `Retiro en ${storeName}` : `Delivery${zoneName ? ` a ${zoneName}` : ""}`;
  return scheduledDate ? `${where} · ${formatDeliverySlot(scheduledDate, scheduledHour, asap)}` : where;
}

export function payableFromCreated(
  created: HamBreadCreatedOrder,
  delivery: Delivery,
  items: PayableOrder["items"],
): PayableOrder {
  return {
    token: created.token,
    code: created.code,
    delivery: deliveryText(delivery),
    items,
    totalUsd: created.totalUsd,
    totalBs: created.totalBs,
    account: created.payment,
    expiresAt: created.paymentExpiresAt ?? created.serverTime,
    offsetMs: clockOffset(created.serverTime, Date.now()),
  };
}

/** `null` si ya no se puede pagar. */
export function payableFromPublic(token: string, order: PublicHamBreadOrder): PayableOrder | null {
  if (order.status !== "awaiting_payment" || order.payment !== "unreported" || !order.checkout || !order.paymentExpiresAt) return null;
  return {
    token,
    code: order.code,
    delivery: deliveryText(order),
    items: order.items,
    ...order.checkout,
    expiresAt: order.paymentExpiresAt,
    offsetMs: clockOffset(order.serverTime, Date.now()),
  };
}

/** El delivery de un pedido que iba a retirarse (la-bodega-api spec 209); `null` si no se puede pagar. */
export function payableDelivery(token: string, order: PublicHamBreadOrder): PayableOrder | null {
  const upgrade = order.deliveryUpgrade;
  if (upgrade?.state !== "awaiting_payment" || !upgrade.checkout || !upgrade.paymentExpiresAt) return null;
  const newHour = upgrade.scheduledHour;
  return {
    token,
    code: order.code,
    delivery: [
      deliveryText({
        ...order,
        mode: "delivery",
        zoneName: upgrade.zoneName,
        scheduledHour: newHour ?? order.scheduledHour,
        asap: newHour === null && order.asap,
      }),
      upgrade.address,
    ]
      .filter(Boolean)
      .join(" · "),
    items: order.items,
    ...upgrade.checkout,
    expiresAt: upgrade.paymentExpiresAt,
    offsetMs: clockOffset(order.serverTime, Date.now()),
  };
}

// ---------------------------------------------------------------------------
// El pedido sin pagar se recuerda en el dispositivo: recargar no crea otro.
// ---------------------------------------------------------------------------

export const CART_KEY = "labodega-pan-de-jamon";
const PENDING_KEY = "labodega-pan-de-jamon-por-pagar";

/** Lo que hace falta para seguir después de pagar. */
export type PlacedOrder = {
  token: string;
  code: string;
  orderUrl: string | null;
  ownedByMember: boolean;
  summary: Omit<OrderSummary, "reference">;
  /** WhatsApp del local, solo dígitos. */
  whatsapp: string;
  /** Lo que se mandó a registrar; la respuesta pudo perderse. */
  payment?: ReportedPayment;
};

export function savePending(order: PlacedOrder) {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(order));
  } catch {
    // Sin almacenamiento el pago sigue; solo no se recupera al recargar.
  }
}

export function readPending(): PlacedOrder | null {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    return raw ? (JSON.parse(raw) as PlacedOrder) : null;
  } catch {
    return null;
  }
}

export function rememberPayment(token: string, payment: ReportedPayment) {
  const pending = readPending();
  if (pending?.token === token) savePending({ ...pending, payment });
}

export function clearPending() {
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch {
    // Nada guardado.
  }
}

/** Se pagó desde el enlace: en este dispositivo ya no queda carrito por pedir. */
export function finishPending(token: string) {
  if (readPending()?.token !== token) return;
  clearPending();
  try {
    localStorage.removeItem(CART_KEY);
  } catch {
    // Persistencia opcional.
  }
}
