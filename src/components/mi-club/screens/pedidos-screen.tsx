"use client";

import Link from "next/link";
import { Bike, CheckCircle2, ChefHat, ChevronDown, Clock, QrCode, ShoppingBag, Store, XCircle, type LucideIcon } from "lucide-react";
import { fetchMyHamBreadOrders, type MemberHamBreadOrder, type MemberHamBreadStatus } from "@/lib/pan-de-jamon-api";
import { HamBreadOrderSteps } from "@/components/pan-de-jamon/ham-bread-order-steps";
import { formatDeliverySlot } from "@/components/pan-de-jamon/when";
import { Skeleton } from "../pieces";
import { useHamBreadClub } from "../use-ham-bread-club";

/*
 * Pedidos en Bodega Club (la-bodega-api spec 194): los pedidos reales de pan de
 * jamón del socio, más los que hizo sin cuenta con su cédula. Reemplaza la
 * vista de ejemplo que había mientras las ventas online no estaban enlazadas.
 */

const STATUS: Record<MemberHamBreadStatus, { label: string; icon: LucideIcon; tone?: "coral" }> = {
  awaiting_payment: { label: "Por pagar", icon: Clock, tone: "coral" },
  payment_review: { label: "Pago en revisión", icon: Clock, tone: "coral" },
  payment_verified: { label: "Pago verificado", icon: CheckCircle2 },
  preparing: { label: "En preparación", icon: ChefHat },
  dispatched: { label: "En camino", icon: Bike },
  delivered: { label: "Entregado", icon: CheckCircle2 },
  cancelled: { label: "Cancelado", icon: XCircle, tone: "coral" },
};

const clock = new Intl.DateTimeFormat("es-VE", { timeZone: "America/Caracas", hour: "numeric", minute: "2-digit" });
const usd = new Intl.NumberFormat("es-VE", { style: "currency", currency: "USD" });

const EMPTY: MemberHamBreadOrder[] = [];

export function PedidosScreen() {
  const { loading, error, data: orders, reload } = useHamBreadClub(fetchMyHamBreadOrders, EMPTY);

  return (
    <div className="view view-pedidos">
      <div className="v-head">
        <h1>Pedidos</h1>
        <p>Tus pedidos de pan de jamón: el estado de tu pago y de la entrega.</p>
      </div>

      {loading ? (
        <Skeleton height={240} />
      ) : error && orders.length === 0 ? (
        <div className="empty">
          <XCircle aria-hidden="true" />
          <b>No pudimos cargar tus pedidos</b>
          <span>Revisa tu conexión e intenta de nuevo.</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => void reload()}>
            Reintentar
          </button>
        </div>
      ) : orders.length === 0 ? (
        <div className="empty">
          <ShoppingBag aria-hidden="true" />
          <b>Todavía no tienes pedidos</b>
          <span>Pide tu pan de jamón con tu cuenta y síguelo desde aquí.</span>
          <Link href="/pan-de-jamon" className="btn btn-pop btn-sm">
            Pedir pan de jamón
          </Link>
        </div>
      ) : (
        <div className="view" style={{ alignContent: "start" }}>
          {orders.map((order) => (
            <OrderTile key={order.id} order={order} />
          ))}
          <Link href="/pan-de-jamon" className="btn btn-ghost btn-sm" style={{ justifySelf: "start" }}>
            <ShoppingBag aria-hidden="true" />
            Hacer otro pedido
          </Link>
        </div>
      )}
    </div>
  );
}

function OrderTile({ order }: { order: MemberHamBreadOrder }) {
  const status = STATUS[order.status];
  const StatusIcon = status.icon;
  const label = order.status === "delivered" && order.mode === "pickup" ? "Retirado" : status.label;
  const where = order.mode === "pickup" ? `Retiro en ${order.storeName}` : `Delivery${order.zoneName ? ` a ${order.zoneName}` : ""}`;
  return (
    <section className="tile" aria-label={`Pedido ${order.code}`}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div style={{ minWidth: 0 }}>
          <small className="muted">{order.code}</small>
          <h2 style={{ margin: "4px 0 6px" }}>
            {order.scheduledDate ? formatDeliverySlot(order.scheduledDate, order.scheduledHour, order.asap) : "Pan de jamón"}
          </h2>
          <p className="muted-sm" style={{ display: "flex", alignItems: "center", gap: 6, margin: 0 }}>
            {order.mode === "pickup" ? <Store size={15} aria-hidden="true" /> : <Bike size={15} aria-hidden="true" />}
            {where}
          </p>
        </div>
        <span className={`pill${status.tone ? ` ${status.tone}` : ""}`}>
          <StatusIcon aria-hidden="true" />
          {label}
        </span>
      </div>

      <ul style={{ listStyle: "none", margin: "14px 0 0", padding: 0, display: "grid", gap: 4 }}>
        {order.items.map((item) => (
          <li key={item.name} style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
            <span>{item.name}</span>
            <span className="tab-nums">x{item.quantity}</span>
          </li>
        ))}
      </ul>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 14, flexWrap: "wrap" }}>
        <strong className="tab-nums">{usd.format(order.totalUsd)}</strong>
        {order.hasPass ? (
          <Link href={`/mi-club/wallet#pase-${order.id}`} className="btn btn-pop btn-sm">
            <QrCode aria-hidden="true" />
            Ver pase
          </Link>
        ) : order.status === "awaiting_payment" && order.payUrl ? (
          <span style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            {order.paymentExpiresAt && <small className="muted">Tienes hasta las {clock.format(new Date(order.paymentExpiresAt))}</small>}
            <a href={order.payUrl} className="btn btn-pop btn-sm">
              Terminar de pagar
            </a>
          </span>
        ) : order.ownership === "cedula" ? (
          <small className="muted">Hecho sin cuenta con tu cédula</small>
        ) : order.status === "payment_review" ? (
          <small className="muted">Te avisamos cuando lo verifiquemos</small>
        ) : null}
      </div>

      {order.timeline && (
        <details className="order-steps-toggle">
          <summary>
            Ver recorrido del pedido
            <ChevronDown size={18} aria-hidden="true" />
          </summary>
          <HamBreadOrderSteps timeline={order.timeline} />
        </details>
      )}
    </section>
  );
}
