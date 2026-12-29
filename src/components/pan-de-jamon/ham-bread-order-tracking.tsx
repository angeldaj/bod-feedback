"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { MotionConfig } from "motion/react";
import { CheckCircle2, Clock, PackageCheck, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PedidosApiError } from "@/lib/pedidos-api";
import { fetchHamBreadHome, fetchHamBreadOrder, type PaymentTarget, type PublicHamBreadOrder } from "@/lib/pan-de-jamon-api";
import { cls } from "@/components/pedidos/shared";
import { DeliveryUpgradeCard, DeliveryUpgradeForm } from "./delivery-upgrade";
import { HamBreadOrderSteps } from "./ham-bread-order-steps";
import { HamBreadPayment } from "./ham-bread-payment";
import { OrderGone } from "./order-gone";
import { PaymentCheck } from "./payment-check";
import { paymentOf, type ReportedPayment } from "./reported-payment";
import { finishPending, payableDelivery, payableFromPublic } from "./payable-order";
import { formatDeliverySlot } from "./when";
import { PickupPass } from "./pickup-pass";
import { SaveToClub } from "./save-to-club";
import "./navidad.css";

/** Mientras se espera el pago se refresca seguido; luego, con calma. */
const REFRESH_WAITING_MS = 10_000;
const REFRESH_MS = 60_000;

type LoadState = { kind: "loading" } | { kind: "missing" } | { kind: "error" } | { kind: "ready"; order: PublicHamBreadOrder };

const pickedUpAt = new Intl.DateTimeFormat("es-VE", {
  timeZone: "America/Caracas",
  day: "numeric",
  month: "long",
  hour: "numeric",
  minute: "2-digit",
});

/**
 * Enlace del pedido de pan de jamón (spec 193): el QR de retiro cuando el pago
 * está validado, o el estado del pedido. Es lo que el cliente muestra en caja.
 * `startDelivery` (`?delivery=1`) abre directo el cambio a delivery (la-bodega-api spec 209).
 */
export function HamBreadOrderTracking({ token, startDelivery = false }: { token: string; startDelivery?: boolean }) {
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  /** Recién pagado aquí: se busca y, si no aparece, se revisan los datos (spec 206). */
  const [checking, setChecking] = useState<{ payment: ReportedPayment; target: PaymentTarget } | null>(null);
  /** Está eligiendo o pagando que se lo lleven. */
  const [delivering, setDelivering] = useState(startDelivery);
  const [deliveryNotice, setDeliveryNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setState({ kind: "ready", order: await fetchHamBreadOrder(token) });
    } catch (error) {
      setState((current) =>
        error instanceof PedidosApiError && error.status === 404
          ? { kind: "missing" }
          : current.kind === "ready"
            ? current // Un refresco fallido no borra el QR que ya se ve.
            : { kind: "error" },
      );
    }
  }, [token]);

  const upgrade = state.kind === "ready" ? (state.order.deliveryUpgrade ?? null) : null;
  const payingDelivery = delivering && upgrade?.state === "awaiting_payment";
  const waiting =
    state.kind === "ready" &&
    (state.order.status === "awaiting_payment" || upgrade?.state === "searching" || upgrade?.state === "in_review");
  // Mientras se paga, el propio paso de pago consulta al servidor.
  const paying = payingDelivery || (state.kind === "ready" && state.order.payment === "unreported" && waiting);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (paying) return;
    const refresh = () => {
      if (document.visibilityState === "visible") void load();
    };
    const timer = window.setInterval(refresh, waiting ? REFRESH_WAITING_MS : REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [load, waiting, paying]);

  return (
    <MotionConfig reducedMotion="user">
      <div aria-hidden="true" className="pop-page-base" />
      <div aria-hidden="true" className="pop-page-glow pop-page-glow--warm" />
      <main className="pedidos-root pan-navidad relative z-[1] mx-auto flex min-h-dvh w-full max-w-[520px] flex-col gap-6 px-4 pt-6 pb-24">
        <header>
          <Link href="/pan-de-jamon" className="flex flex-col gap-1">
            <span className="font-serif text-[26px] font-semibold leading-none tracking-tight text-cream">La Bodega</span>
            <span className="pl-[0.1em] text-[10.5px] font-medium uppercase tracking-[0.28em] text-label">Pan de jamón</span>
          </Link>
        </header>

        {state.kind === "loading" && (
          <div className="flex flex-col gap-3" role="status" aria-label="Cargando tu pedido">
            <div className="mx-auto h-64 w-64 animate-pulse rounded-[22px] bg-[rgba(247,242,231,0.05)]" />
            <div className="h-24 animate-pulse rounded-[22px] bg-[rgba(247,242,231,0.05)]" />
          </div>
        )}
        {state.kind === "missing" && (
          <Message title="Pedido no encontrado">
            Revisa que el enlace esté completo. Si lo copiaste de WhatsApp, ábrelo desde ahí.
          </Message>
        )}
        {state.kind === "error" && (
          <Message title="No pudimos cargar tu pedido">
            Revisa tu conexión e intenta de nuevo.
            <Button variant="popGhost" size="popMd" className="mt-4" onClick={() => void load()}>
              Reintentar
            </Button>
          </Message>
        )}
        {state.kind === "ready" && checking && (
          <PaymentCheck
            token={token}
            target={checking.target}
            payment={checking.payment}
            onDone={(result) => {
              if (result.order) setState({ kind: "ready", order: result.order });
              setChecking(null);
              setDelivering(false);
              void load();
            }}
          />
        )}
        {state.kind === "ready" &&
          !checking &&
          (delivering && (upgrade?.state === "offer" || upgrade?.state === "awaiting_payment") ? (
            <DeliveryFlow
              order={state.order}
              token={token}
              notice={deliveryNotice}
              onOrder={(order) => {
                setDeliveryNotice(null);
                setState({ kind: "ready", order });
              }}
              onReported={(order, payment) => {
                if (payment && paymentOf(order, "delivery").state !== "verified") setChecking({ payment, target: "delivery" });
                else setDelivering(false);
                setState({ kind: "ready", order });
              }}
              onExpired={() => {
                setDeliveryNotice("Se acabó el tiempo para pagar. No transfieras: confirma otra vez para ver el monto actual.");
                void load();
              }}
              onChange={() => void load()}
              onBack={() => setDelivering(false)}
            />
          ) : (
            <OrderView
              order={state.order}
              token={token}
              // Llegó con el enlace del delivery, pero ya no se puede.
              deliveryGone={delivering && !upgrade}
              onDelivery={() => {
                setDeliveryNotice(null);
                setDelivering(true);
              }}
              onOrder={(order, payment) => {
                finishPending(token);
                if (order.payment !== "verified" && payment) setChecking({ payment, target: "order" });
                setState({ kind: "ready", order });
              }}
              onGone={() => void load()}
            />
          ))}
      </main>
    </MotionConfig>
  );
}

/** Elegir a dónde y pagar el envío; el pedido sigue siendo de retiro hasta verificar el pago. */
function DeliveryFlow({
  order,
  token,
  notice,
  onOrder,
  onReported,
  onExpired,
  onChange,
  onBack,
}: {
  order: PublicHamBreadOrder;
  token: string;
  notice: string | null;
  onOrder: (order: PublicHamBreadOrder) => void;
  onReported: (order: PublicHamBreadOrder, payment: ReportedPayment | null) => void;
  onExpired: () => void;
  onChange: () => void;
  onBack: () => void;
}) {
  const payable = payableDelivery(token, order);
  if (!payable) return <DeliveryUpgradeForm order={order} token={token} notice={notice} onConfirmed={onOrder} onRefresh={onChange} onBack={onBack} />;
  return (
    <>
      <HamBreadPayment order={payable} target="delivery" onReported={onReported} onGone={onExpired} onChangeOrder={onChange} />
      <button type="button" onClick={onBack} className="min-h-11 self-center text-[16px] font-semibold text-cream underline underline-offset-4">
        Ver mi QR de retiro
      </button>
    </>
  );
}

function OrderView({
  order,
  token,
  deliveryGone,
  onDelivery,
  onOrder,
  onGone,
}: {
  order: PublicHamBreadOrder;
  token: string;
  deliveryGone: boolean;
  onDelivery: () => void;
  /** El pago quedó registrado. */
  onOrder: (order: PublicHamBreadOrder, payment: ReportedPayment | null) => void;
  onGone: () => void;
}) {
  const date = order.scheduledDate ? formatDeliverySlot(order.scheduledDate, order.scheduledHour, order.asap) : null;
  const payable = payableFromPublic(token, order);
  if (payable) return <HamBreadPayment order={payable} onReported={onOrder} onGone={onGone} />;
  if (order.status === "expired") {
    return (
      <>
        <ExpiredOrder order={order} />
        <OrderSteps order={order} />
      </>
    );
  }
  return (
    <section className="flex flex-col items-center gap-4 text-center">
      <span className={cls.eyebrow}>Pedido {order.code}</span>
      {order.status === "ready" && order.qr ? (
        <>
          <h1 className={cls.title}>¡Listo para retirar, {order.firstName}!</h1>
          <p className="m-0 max-w-[34ch] text-[16px] leading-relaxed text-body">Muestra este QR en caja. El pago ya está validado.</p>
          <PickupPass order={order} />
          <DeliveryUpgradeCard order={order} gone={deliveryGone} onOpen={onDelivery} />
        </>
      ) : order.status === "ready" ? (
        <StatusCard icon={<CheckCircle2 size={48} strokeWidth={1.5} />} title={order.deliveryUpgrade?.state === "verified" ? "Tu pedido va por delivery" : `¡Pago validado, ${order.firstName}!`}>
          {order.mode === "delivery"
            ? `Tu pan de jamón llega${date ? ` el ${date}` : ""}${order.zoneName ? ` a ${order.zoneName}` : ""}.`
            : `Tu pedido está confirmado${date ? ` para el ${date}` : ""}.`}
        </StatusCard>
      ) : order.status === "awaiting_payment" ? (
        <StatusCard icon={<Clock size={48} strokeWidth={1.5} />} title="Estamos verificando tu pago">
          {order.payment === "in_review"
            ? "Recibimos tu pago y una persona lo está revisando. Esta página se actualiza sola."
            : "Apenas lo encontremos, aquí aparecerá tu confirmación. Esta página se actualiza sola."}
        </StatusCard>
      ) : order.status === "picked_up" ? (
        <StatusCard icon={<PackageCheck size={48} strokeWidth={1.5} />} title={order.mode === "pickup" ? "Pedido retirado" : "Pedido entregado"}>
          {order.pickedUpAt ? `Lo retiraste el ${pickedUpAt.format(new Date(order.pickedUpAt))}. ¡Buen provecho!` : "¡Buen provecho!"}
        </StatusCard>
      ) : (
        <StatusCard icon={<XCircle size={48} strokeWidth={1.5} />} title="Pedido cancelado">
          Si tienes dudas, escríbenos por WhatsApp.
        </StatusCard>
      )}
      {/* Debajo del QR: en caja, lo primero es el QR. */}
      <OrderSteps order={order} />
      {/* Spec 194: el invitado guarda este pedido en su cuenta de Bodega Club. */}
      {!order.ownedByMember && (order.status === "ready" || order.status === "awaiting_payment") && (
        <SaveToClub token={token} mode={order.mode} />
      )}
    </section>
  );
}

function OrderSteps({ order }: { order: PublicHamBreadOrder }) {
  if (!order.timeline) return null;
  return (
    <section className={`${cls.panel} w-full p-5 text-cream`} aria-labelledby="pasos-titulo">
      <h2 id="pasos-titulo" className="m-0 mb-4 text-left text-[18px] font-semibold">
        Recorrido de tu pedido
      </h2>
      <HamBreadOrderSteps timeline={order.timeline} />
    </section>
  );
}

function ExpiredOrder({ order }: { order: PublicHamBreadOrder }) {
  const [whatsapp, setWhatsapp] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    fetchHamBreadHome()
      .then((home) => {
        if (alive) setWhatsapp(home.stores.find((store) => store.name === order.storeName)?.whatsapp || null);
      })
      .catch(() => undefined); // Sin número queda el texto.
    return () => {
      alive = false;
    };
  }, [order.storeName]);
  return (
    <OrderGone reason="expired" code={order.code} whatsapp={whatsapp}>
      <Button variant="pop" size="popLg" className="w-full" render={<Link href="/pan-de-jamon" />} nativeButton={false}>
        Hacer otro pedido
      </Button>
    </OrderGone>
  );
}

function StatusCard({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className={`${cls.panel} flex w-full flex-col items-center gap-3 px-6 py-10`}>
      <span className="text-gold">{icon}</span>
      <h1 className="m-0 text-[22px] font-semibold text-cream">{title}</h1>
      <p className="m-0 max-w-[34ch] text-[16px] leading-relaxed text-body">{children}</p>
    </div>
  );
}

function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className={`${cls.panel} flex flex-col items-center gap-2 px-6 py-12 text-center`}>
      <h1 className="text-[22px] font-semibold text-cream">{title}</h1>
      <div className="flex flex-col items-center text-[16px] text-body">{children}</div>
    </div>
  );
}
