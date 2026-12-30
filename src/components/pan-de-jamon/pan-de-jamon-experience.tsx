"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "motion/react";
import { CheckCircle2, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  fetchDeliveryZones,
  fetchPaymentInfo,
  PedidosApiError,
  type DeliveryZone,
  type PaymentInfo,
  type Product,
} from "@/lib/pedidos-api";
import {
  claimHamBreadOrder,
  createHamBreadOrder,
  fetchHamBreadHome,
  fetchHamBreadOrder,
  fetchHamBreadProducts,
  type HamBreadHome,
  type HamBreadSlot,
  type PublicHamBreadOrder,
} from "@/lib/pan-de-jamon-api";
import { useCart, type CartItem } from "@/components/pedidos/use-cart";
import { buildWhatsappMessage, whatsappUrl } from "@/components/pedidos/format";
import { ProductDialog, type DialogTarget } from "@/components/pedidos/product-dialog";
import { CartBar } from "@/components/pedidos/cart-bar";
import { CartView } from "@/components/pedidos/cart-view";
import { CheckoutForm, initialCheckout, type CheckoutData } from "@/components/pedidos/checkout-form";
import { cls } from "@/components/pedidos/shared";
import {
  CustomerIdField,
  customerIdDigits,
  customerIdError,
} from "./ham-bread-fields";
import { BreadDialogMedia, BreadThumb } from "./bread-media";
import { ChristmasCatalog } from "./christmas-catalog";
import { HamBreadPayment } from "./ham-bread-payment";
import { OrderGone } from "./order-gone";
import {
  CART_KEY,
  clearPending,
  payableFromCreated,
  payableFromPublic,
  readPending,
  savePending,
  type PayableOrder,
  type PlacedOrder,
} from "./payable-order";
import { PaymentCheck } from "./payment-check";
import type { PaymentSearchResult } from "./payment-search";
import type { ReportedPayment } from "./reported-payment";
import { PickupPass } from "./pickup-pass";
import { ClubAuthSheet, type ClubPrefill } from "./club-auth-sheet";
import { ClubChoice } from "./club-choice";
import { SaveToClub } from "./save-to-club";
import {
  availabilityKey,
  coversCart,
  dateOf,
  formatDeliverySlot,
  INITIAL_WHEN,
  forDate,
  maxFor,
  orderFromDate,
  pickupStoresFor,
  slotIsOpen,
  slotOf,
  slotProblem,
  todayBlockedReason,
  type When,
} from "./when";
import { useSlots } from "./use-slots";
import { WhenStep, WhenSummary } from "./when-step";
import { useMember } from "@/lib/member-session";
import type { Member } from "@/lib/loyalty-api";
import { nationalDigits } from "@/lib/phone-ve";
import "./navidad.css";

/**
 * `cuando`: día, hora y modalidad, lo primero (la-bodega-api spec 196); `pago`:
 * el pedido ya está apartado y corre el plazo; `vencido`: se acabó sin pagar.
 * `buscando`: espera del pago (spec 193) y, si no aparece, revisar los datos (spec 206); `validado`: el sistema lo encontró;
 * `enviado`: no apareció a tiempo o lo revisará una persona → WhatsApp.
 */
type Step = "cuando" | "catalogo" | "carrito" | "datos" | "pago" | "vencido" | "buscando" | "validado" | "enviado";

type StoreData = { products: Product[]; zones: DeliveryZone[]; payment: PaymentInfo | null };

const EMPTY: StoreData = { products: [], zones: [], payment: null };
/** Para otro día no hay tope comercial; esto solo acota el contador. */
const MAX_BREADS = 999;

/**
 * Pedido de una visita anterior: se puede pagar, venció, o su pago quedó
 * registrado y este dispositivo no se enteró (se perdió la respuesta o se pagó
 * desde otro). `null` si no hay nada que seguir.
 */
type Resumed = { placed: PlacedOrder; payable: PayableOrder | null; reported: PublicHamBreadOrder | null };

async function resumePending(): Promise<Resumed | null> {
  const placed = readPending();
  if (!placed) return null;
  const order = await fetchHamBreadOrder(placed.token).catch((error) => {
    if (error instanceof PedidosApiError && error.status === 404) return null;
    throw error;
  });
  const payable = order && payableFromPublic(placed.token, order);
  if (payable) return { placed, payable, reported: null };
  clearPending();
  if (!order || order.status === "cancelled") return null;
  return { placed, payable: null, reported: order.status === "expired" ? null : order };
}

type Mode = CheckoutData["mode"];
const apiMode = (mode: Mode) => (mode === "delivery" ? "delivery" : "pickup");
const readyNowText = (left: number) => (left === 1 ? "Queda 1 listo ahora." : `Quedan ${left} listos ahora.`);
/** El mismo local ofrece distinto para retiro y para delivery (la-bodega-api spec 199), y según cuándo se entrega (spec 209). */
const dataKey = (storeId: string, mode: Mode, slot: HamBreadSlot, today: string) => `${storeId}:${mode}:${availabilityKey(slot, today)}`;

async function loadStoreData(id: string, mode: Mode, slot: HamBreadSlot): Promise<StoreData> {
  const [products, zones, payment] = await Promise.all([fetchHamBreadProducts(id, apiMode(mode), slot), fetchDeliveryZones(id), fetchPaymentInfo(id)]);
  return { products, zones, payment };
}

/** Tienda de pan de jamón: primero para cuándo, luego los panes; se aparta y se paga dentro de un plazo. */
export function PanDeJamonExperience() {
  const reduce = useReducedMotion();
  const [home, setHome] = useState<HamBreadHome | null>(null);
  const [pickupStoreId, setPickupStoreId] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<CheckoutData>(initialCheckout);
  const [when, setWhen] = useState<When>(INITIAL_WHEN);
  const slot = home && slotOf(when, home);
  const day = home && dateOf(when, home);
  const forToday = when.kind === "today";
  const stores = home?.stores;
  // Igual que en pedidos: el delivery sale del local que lo hace.
  const deliveryStore = stores?.find((s) => s.deliveryEnabled) ?? null;
  const { stores: pickupStores, peak } = useMemo(
    () => (home ? pickupStoresFor(home, day) : { stores: [], peak: false }),
    [home, day],
  );
  // En día pico hay un solo local: se usa ese sin perder el que había elegido.
  const pickupStore = pickupStores.find((s) => s.id === pickupStoreId) ?? (pickupStores.length === 1 ? pickupStores[0] : null);
  const store = checkout.mode === "delivery" ? deliveryStore : pickupStore;
  const storeId = store?.id ?? null;
  const cart = useCart({ storageKey: CART_KEY, maxQty: MAX_BREADS });
  const { clear: clearCart } = cart;
  const [step, setStep] = useState<Step>("cuando");
  const [loaded, setLoaded] = useState<Record<string, StoreData>>({});
  const { mode } = checkout;
  const storeKey = home && storeId && slot ? dataKey(storeId, mode, slot, home.today) : null;
  const storeData = storeKey ? loaded[storeKey] : undefined;
  const data = storeData ?? EMPTY;
  const loading = !storeData;
  const products = useMemo(
    () =>
      data.products.map((p) => ({
        ...p,
        soldOut: maxFor(p) === 0,
        orderFrom: home && orderFromDate(p, home && slotOf(when, home), home),
      })),
    [data.products, home, when],
  );
  const slotItems = useMemo(() => cart.items.map(({ productId, quantity }) => ({ productId, quantity })), [cart.items]);
  const choosing = step === "cuando" || step === "catalogo" || step === "carrito" || step === "datos";
  const {
    slots,
    failed: slotsFailed,
    refresh: refreshSlots,
  } = useSlots(choosing && day && storeId ? { date: day, storeId, mode: apiMode(mode), items: slotItems } : null);
  const [loadError, setLoadError] = useState(false);
  /** A dónde se vuelve después de «Cambiar» y por qué se volvió a elegir. */
  const [whenReturn, setWhenReturn] = useState<Step>("catalogo");
  const [whenNotice, setWhenNotice] = useState<string | null>(null);
  const [cartNotice, setCartNotice] = useState<string | null>(null);
  /** En el local no alcanza, pero por delivery sí. */
  const [offerDelivery, setOfferDelivery] = useState(false);
  const [payment, setPayment] = useState<ReportedPayment | null>(null);
  const [customerIdType, setCustomerIdType] = useState<"V" | "E">("V");
  const [customerIdNumber, setCustomerIdNumber] = useState("");
  const [customerIdProblem, setCustomerIdProblem] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const [payable, setPayable] = useState<PayableOrder | null>(null);
  const [goneReason, setGoneReason] = useState<"expired" | "cancelled">("expired");
  const [verifiedOrder, setVerifiedOrder] = useState<PublicHamBreadOrder | null>(null);
  const [searchOutcome, setSearchOutcome] = useState<"review" | "timeout" | null>(null);
  const [dialog, setDialog] = useState<{ target: DialogTarget; product?: Product; line?: CartItem } | null>(null);
  // Spec 194: comprar con la cuenta de Bodega Club.
  const session = useMember();
  const member = session.member;
  const [guestChosen, setGuestChosen] = useState(false);
  const [clubOpen, setClubOpen] = useState(false);
  const prefilledFor = useRef<string | null>(null);

  /** Llena nombre, teléfono y cédula con el perfil; quedan editables para este pedido. */
  const prefillFrom = (who: Member) => {
    if (prefilledFor.current === who.id) return;
    prefilledFor.current = who.id;
    setCheckout((current) => ({ ...current, name: who.fullName || current.name, phone: nationalDigits(who.whatsapp) || current.phone }));
    setCustomerIdType(who.nationality);
    setCustomerIdNumber(who.ciDigits);
    setCustomerIdProblem(null);
  };

  // Sesión que ya estaba en el navegador o que se acaba de abrir.
  useEffect(() => {
    if (member) prefillFrom(member);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [member?.id]);

  const signOut = () => {
    prefilledFor.current = null;
    void session.logout();
    setGuestChosen(false);
    setCheckout((current) => ({ ...current, name: "", phone: "" }));
    setCustomerIdNumber("");
  };

  const clubPrefill: ClubPrefill = {
    name: checkout.name.trim(),
    nationality: customerIdType,
    cedula: customerIdDigits(customerIdNumber),
    phone: checkout.phone,
  };

  useEffect(() => {
    let alive = true;
    Promise.all([fetchHamBreadHome(), resumePending()])
      .then(([next, resumed]) => {
        if (!alive) return;
        setHome(next);
        if (resumed) {
          setPlaced(resumed.placed);
          setPayable(resumed.payable);
          if (resumed.reported) {
            const verified = resumed.reported.payment === "verified";
            setPayment(resumed.placed.payment ?? null);
            setVerifiedOrder(verified ? resumed.reported : null);
            clearCart();
            setStep(verified ? "validado" : "buscando");
          } else setStep(resumed.payable ? "pago" : "vencido");
        }
        setPickupStoreId(next.stores.find((s) => s.pickupEnabled)?.id ?? null);
        if (!next.stores.some((s) => s.deliveryEnabled)) setCheckout((current) => ({ ...current, mode: "retiro" }));
      })
      .catch(() => {
        if (alive) setLoadError(true);
      });
    return () => {
      alive = false;
    };
  }, [clearCart]);

  useEffect(() => {
    if (!storeId || !storeKey || !slot || !loading) return;
    let alive = true;
    loadStoreData(storeId, mode, slot)
      .then((next) => {
        if (alive) setLoaded((current) => ({ ...current, [storeKey]: next }));
      })
      .catch(() => {
        if (alive) setLoadError(true);
      });
    return () => {
      alive = false;
    };
    // `storeKey` resume el local, la modalidad y cuándo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeKey, loading]);

  const { sync: syncCart } = cart;
  useEffect(() => {
    if (!loading) syncCart(data.products);
  }, [data.products, loading, syncCart, cart.items.length]);

  const go = (next: Step) => {
    setStep(next);
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  const unavailable = useMemo(() => {
    if (loading) return new Set<string>();
    const orderable = new Set(products.filter((p) => !p.soldOut).map((p) => p.id));
    return new Set(cart.items.map((i) => i.productId).filter((id) => !orderable.has(id)));
  }, [cart.items, products, loading]);
  const limits = useMemo(() => new Map(products.flatMap((p) => (Number.isFinite(maxFor(p)) ? [[p.id, maxFor(p)] as const] : []))), [products]);
  /** El carrito creció y ya no cabe en la hora elegida. Si lo que falta es pan, lo dice cada línea. */
  const cartSlotProblem = slot && slots && cart.count > 0 && !slotIsOpen(slots, slot) && coversCart(cart.items, products) ? slotProblem(slot) : null;

  const openLine = (line: CartItem) => {
    const product = data.products.find((p) => p.id === line.productId);
    setDialog({
      line,
      target: {
        name: line.name,
        description: product?.description ?? "",
        price: line.price,
        image: line.image,
        quantity: line.quantity,
        note: line.note,
        editing: true,
      },
    });
  };

  const confirmDialog = (quantity: number, note: string) => {
    if (dialog?.line) cart.update(dialog.line.lineId, quantity, note);
    else if (dialog?.product) cart.add(dialog.product, quantity, note);
    setDialog(null);
  };

  const openProduct = (product: Product) => {
    if (product.soldOut) {
      if (product.orderFrom) openOrderFor(product, product.orderFrom);
      return;
    }
    const line = cart.items.find((item) => item.productId === product.id);
    // Ya tiene todos los que quedan: se abre su línea en vez de ofrecer más.
    if (line && line.quantity >= maxFor(product)) openLine(line);
    else setDialog({ product, target: { ...product, quantity: 1, note: "", editing: false } });
  };

  /** Cuántos admite el diálogo: los que quedan, menos los que ya están en el carrito. */
  const dialogMax = (() => {
    const id = dialog?.line?.productId ?? dialog?.product?.id;
    const limit = (id ? limits.get(id) : undefined) ?? MAX_BREADS;
    const inCart = dialog?.product ? (cart.items.find((item) => item.productId === id)?.quantity ?? 0) : 0;
    return Math.max(1, limit - inCart);
  })();

  /** Vuelve a pedir catálogo y temporada: el stock y las fechas cambian solos. */
  const refreshShop = async () => {
    const key = storeKey;
    refreshSlots();
    const [nextHome, next] = await Promise.all([fetchHamBreadHome(), storeId && slot ? loadStoreData(storeId, mode, slot) : null]);
    setHome(nextHome);
    // Lo leído para otra entrega ya puede ser viejo.
    if (key && next) setLoaded({ [key]: next });
    return nextHome;
  };

  const changeWhen = (next: When) => {
    setWhen(next);
    setWhenNotice(null);
  };

  const openWhen = (from: Step, notice: string | null = null) => {
    setWhenReturn(from === "carrito" || from === "datos" ? from : "catalogo");
    setWhenNotice(notice);
    go("cuando");
  };

  /** Un pan por encargo que hoy no hay: se elige la hora de la próxima fecha. El carrito no se toca. */
  const openOrderFor = (product: Product, date: string) => {
    if (!home) return;
    setWhen({ kind: "later", date, hour: null, asap: false });
    const all = cart.count > 0 ? " Todo tu pedido se entrega ese día." : "";
    openWhen("catalogo", `${product.name} es por encargo: elige a qué hora lo quieres ${forDate(date, home.today)}.${all}`);
  };

  const openCart = () => {
    setCartNotice(null);
    setOfferDelivery(false);
    // Para hoy se vende lo que hay: se mira de nuevo antes de revisar el carrito.
    if (forToday) void refreshShop().catch(() => undefined);
    go("carrito");
  };

  /** Aparta el pedido (la-bodega-api spec 196); el pago se registra en el paso siguiente. */
  const placeOrder = async () => {
    if (!store || !slot) return;
    setSubmitting(true);
    setSubmitError(null);
    const items = cart.items;
    try {
      const created = await createHamBreadOrder({
        storeId: store.id,
        mode: checkout.mode === "delivery" ? "delivery" : "pickup",
        customerName: checkout.name.trim(),
        customerPhone: checkout.phone.trim(),
        zoneId: checkout.mode === "delivery" ? checkout.zoneId : undefined,
        address: checkout.mode === "delivery" ? checkout.address.trim() : undefined,
        scheduledDate: slot.date,
        scheduledHour: slot.hour ?? undefined,
        asap: slot.asap || undefined,
        customerIdType,
        customerIdNumber: customerIdDigits(customerIdNumber),
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity, note: i.note || undefined })),
      }, member ? session.accessToken : null);
      let ownedByMember = created.ownedByMember;
      // El token pudo vencer: se creó como invitado y se reclama con la sesión renovada.
      if (member && !ownedByMember) {
        ownedByMember = await session
          .authedRequest((accessToken) => claimHamBreadOrder(created.token, accessToken))
          .then(() => true)
          .catch(() => false);
      }
      const zone = data.zones.find((z) => z.id === checkout.zoneId);
      const next: PlacedOrder = {
        token: created.token,
        code: created.code,
        orderUrl: created.orderUrl,
        ownedByMember,
        whatsapp: data.payment?.whatsapp || store.whatsapp,
        summary: {
          code: created.code,
          name: checkout.name.trim(),
          phone: checkout.phone.trim(),
          mode: checkout.mode,
          zone,
          address: checkout.address.trim(),
          store: { name: store.name, address: store.address },
          items,
          subtotal: created.subtotalUsd,
          deliveryFee: created.deliveryFeeUsd,
          total: created.totalUsd,
          totalBs: created.totalBs,
          rate: created.rate,
          deliveryDate: formatDeliverySlot(slot.date, slot.hour, slot.asap),
        },
      };
      savePending(next);
      setPlaced(next);
      setPayable(
        payableFromCreated(
          created,
          {
            mode: checkout.mode === "delivery" ? "delivery" : "pickup",
            storeName: store.name,
            zoneName: zone?.name ?? null,
            scheduledDate: slot.date,
            scheduledHour: slot.hour,
            asap: slot.asap,
          },
          items.map(({ name, quantity }) => ({ name, quantity })),
        ),
      );
      go("pago");
    } catch (error) {
      if (!(error instanceof PedidosApiError) || error.status >= 500) {
        setSubmitError("No pudimos registrar tu pedido. Revisa tu conexión e intenta de nuevo.");
      } else if (error.status === 409) {
        // Se agotó algo o cambió el calendario: se muestra lo vigente donde se corrige.
        const nextHome = await refreshShop().catch(() => null);
        if (error.code === "STOCK_INSUFFICIENT" || error.code === "PRODUCT_UNAVAILABLE_TODAY") {
          setCartNotice(error.message);
          setOfferDelivery(
            error.code === "STOCK_INSUFFICIENT" &&
              checkout.mode === "retiro" &&
              deliveryStore !== null &&
              (await fetchHamBreadProducts(deliveryStore.id, "delivery", slot)
                .then((everywhere) => coversCart(items, everywhere))
                .catch(() => false)),
          );
          go("carrito");
        } else if (
          error.code === "PEAK_DAY_STORE" ||
          error.code === "HOUR_UNAVAILABLE" ||
          error.code === "HOUR_FULL" ||
          (nextHome && !nextHome.dates.includes(slot.date))
        ) {
          openWhen("datos", error.message);
        } else setSubmitError(error.message);
      } else setSubmitError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const paymentReported = (reported: PublicHamBreadOrder, paid: ReportedPayment | null) => {
    setPayment(paid);
    clearPending();
    cart.clear();
    if (reported.payment === "verified") {
      setVerifiedOrder(reported);
      go("validado");
    } else go("buscando");
  };

  const finishSearch = (result: PaymentSearchResult, paid: ReportedPayment | null) => {
    setPayment(paid);
    if (result.kind === "verified") {
      setVerifiedOrder(result.order);
      go("validado");
    } else {
      setSearchOutcome(result.kind);
      go("enviado");
    }
  };

  const startOver = () => {
    setPayment(null);
    setPlaced(null);
    setPayable(null);
    setVerifiedOrder(null);
    setSearchOutcome(null);
    setSubmitError(null);
    void refreshShop().catch(() => undefined);
    openWhen(cart.count > 0 ? "carrito" : "catalogo");
  };

  const whatsappHref = placed ? whatsappUrl(placed.whatsapp, buildWhatsappMessage({ ...placed.summary, reference: payment?.reference ?? "" })) : "#";
  const deliveryDate = placed?.summary.deliveryDate ?? "";

  // Cerrada la temporada, el pedido ya enviado se sigue mostrando.
  const closed = home !== null && !placed && (!home.open || home.stores.length === 0);

  const whenSummary = slot && (
    <WhenSummary slot={slot} today={home.today} mode={checkout.mode} store={pickupStore} onChange={() => openWhen(step)} />
  );

  return (
    <MotionConfig reducedMotion="user">
      <div aria-hidden="true" className="pop-page-base" />
      <div aria-hidden="true" className="pop-page-glow pop-page-glow--warm" />
      <div aria-hidden="true" className="navidad-flakes" />

      <main className="pedidos-root pan-navidad relative z-[1] mx-auto flex min-h-dvh w-full max-w-[1200px] flex-col px-4 pb-32 md:px-8">
        {loadError ? (
          <p role="alert" className="py-24 text-center text-[17px] text-coral">
            No pudimos cargar la tienda. Revisa tu conexión e intenta de nuevo.
          </p>
        ) : closed ? (
          <div className="flex flex-col items-center gap-4 py-24 text-center text-[17px] text-body">
            <p>Por ahora no estamos recibiendo pedidos de pan de jamón. Vuelve pronto.</p>
          </div>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className={step === "catalogo" ? undefined : "mx-auto w-full max-w-[960px]"}
            >
              {step === "cuando" &&
                (home ? (
                  <WhenStep
                    home={home}
                    when={when}
                    onWhen={changeWhen}
                    todayBlocked={todayBlockedReason(home)}
                    slots={slots}
                    slotsFailed={slotsFailed}
                    onRetrySlots={refreshSlots}
                    hasCart={cart.count > 0}
                    whatsapp={store?.whatsapp ?? ""}
                    mode={checkout.mode}
                    onMode={(next) => setCheckout((current) => ({ ...current, mode: next }))}
                    canDeliver={!!deliveryStore}
                    pickupStores={pickupStores}
                    pickupStore={pickupStore}
                    onPickupStore={setPickupStoreId}
                    peak={peak}
                    notice={whenNotice}
                    onContinue={() => {
                      setWhenNotice(null);
                      setSubmitError(null);
                      // El aviso del carrito era de lo elegido antes.
                      setCartNotice(null);
                      setOfferDelivery(false);
                      go(whenReturn);
                    }}
                  />
                ) : (
                  <div className="mx-auto mt-10 flex max-w-[560px] flex-col gap-4" role="status" aria-label="Cargando la tienda">
                    <div className="h-16 animate-pulse rounded-[18px] bg-[rgba(247,242,231,0.05)]" />
                    <div className="h-32 animate-pulse rounded-[22px] bg-[rgba(247,242,231,0.05)]" />
                  </div>
                ))}
              {step === "catalogo" && (
                <ChristmasCatalog
                  products={products}
                  asap={slot?.asap ?? false}
                  today={home?.today ?? ""}
                  summary={whenSummary}
                  cart={cart.items}
                  cartCount={cart.count}
                  loading={loading}
                  onSelect={openProduct}
                  onOpenCart={openCart}
                />
              )}
              {step === "carrito" && (
                <CartView
                  items={cart.items}
                  subtotal={cart.subtotal}
                  unavailable={unavailable}
                  maxQty={MAX_BREADS}
                  limits={limits}
                  limitText={slot?.asap ? readyNowText : undefined}
                  notice={
                    <>
                      {whenSummary}
                      {cartSlotProblem && (
                        <p role="alert" className="m-0 rounded-[16px] border border-coral px-4 py-3 text-[16px] leading-snug text-cream">
                          {cartSlotProblem}
                        </p>
                      )}
                      {cartNotice && (
                        <div role="alert" className="rounded-[16px] border border-coral px-4 py-3 text-[16px] leading-snug text-cream">
                          {cartNotice}
                          {offerDelivery && (
                            <button
                              type="button"
                              onClick={() => {
                                setCheckout((current) => ({ ...current, mode: "delivery" }));
                                setCartNotice(null);
                                setOfferDelivery(false);
                              }}
                              className="mt-1 block min-h-11 text-left font-semibold text-gold underline underline-offset-4"
                            >
                              Con delivery sí alcanza: cambiar a delivery
                            </button>
                          )}
                        </div>
                      )}
                    </>
                  }
                  onBack={() => go("catalogo")}
                  onEdit={openLine}
                  onQuantity={(item, q) => cart.update(item.lineId, q, item.note)}
                  onRemove={(item) => cart.remove(item.lineId)}
                  onContinue={() => (cartSlotProblem ? openWhen("carrito", cartSlotProblem) : go("datos"))}
                  thumbnail={(item) => <BreadThumb name={item.name} />}
                />
              )}
              {step === "datos" && home && (
                <CheckoutForm
                  data={checkout}
                  onChange={setCheckout}
                  zones={(checkout.mode === "delivery" && data.zones) || []}
                  canDeliver={!!deliveryStore}
                  pickupStores={pickupStores}
                  pickupStore={pickupStore}
                  onPickupStore={setPickupStoreId}
                  loading={loading}
                  modeChosen
                  unavailableCount={cart.items.filter((i) => unavailable.has(i.productId)).length}
                  onBack={() => go("carrito")}
                  onContinue={() => void placeOrder()}
                  submitLabel="Apartar y pagar"
                  submitting={submitting}
                  error={submitError}
                  intro={
                    <>
                      {whenSummary}
                      <ClubChoice
                        member={member}
                        loading={session.loading}
                        guest={guestChosen}
                        onClub={() => setClubOpen(true)}
                        onGuest={() => setGuestChosen(true)}
                        onSignOut={signOut}
                      />
                    </>
                  }
                  validateExtra={() => {
                    const idProblem = customerIdError(customerIdNumber);
                    setCustomerIdProblem(idProblem);
                    return !idProblem;
                  }}
                >
                  <CustomerIdField
                    type={customerIdType}
                    onType={setCustomerIdType}
                    number={customerIdNumber}
                    onNumber={(value) => {
                      setCustomerIdNumber(value);
                      setCustomerIdProblem(null);
                    }}
                    error={customerIdProblem}
                  />
                </CheckoutForm>
              )}
              {step === "pago" && payable && (
                <HamBreadPayment
                  key={payable.token}
                  order={payable}
                  onReported={paymentReported}
                  onGone={(reason) => {
                    clearPending();
                    setGoneReason(reason);
                    go("vencido");
                  }}
                  onChangeOrder={() => {
                    clearPending();
                    setPlaced(null);
                    setPayable(null);
                    void refreshShop().catch(() => undefined);
                    // Al recargar se pierde el día elegido, no el carrito.
                    if (slot) go("carrito");
                    else openWhen("carrito");
                  }}
                />
              )}
              {step === "vencido" && placed && (
                <OrderGone reason={goneReason} code={placed.code} whatsapp={placed.whatsapp || null}>
                  <Button variant="pop" size="popLg" className="w-full max-w-[360px]" onClick={startOver}>
                    Hacer otro pedido
                  </Button>
                </OrderGone>
              )}
              {step === "buscando" && placed && <PaymentCheck token={placed.token} payment={payment} onDone={finishSearch} />}
              {step === "validado" && placed && verifiedOrder && (
                <div className="flex flex-col items-center gap-5 pt-16 text-center">
                  <motion.span
                    className="text-gold"
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 260, damping: 16 }}
                  >
                    <CheckCircle2 size={64} strokeWidth={1.5} />
                  </motion.span>
                  <span className={cls.eyebrow}>Pedido {placed.code}</span>
                  <h1 className={cls.title}>¡Tu pago fue validado en el sistema!</h1>
                  {placed.ownedByMember ? (
                    <p className="max-w-[36ch] text-[17px] leading-relaxed text-body">
                      {verifiedOrder.mode === "delivery"
                        ? `Tu pan de jamón llega el ${deliveryDate}${verifiedOrder.zoneName ? ` a ${verifiedOrder.zoneName}` : ""}. Sigue tu pedido desde Bodega Club.`
                        : `Tu pase de retiro ya está en tu Wallet de Bodega Club. Muéstralo en caja el ${deliveryDate}.`}
                    </p>
                  ) : verifiedOrder.qr ? (
                    <>
                      <p className="max-w-[36ch] text-[17px] leading-relaxed text-body">
                        Muestra este QR en caja para retirar tu pan de jamón. Guarda el enlace: ahí lo tendrás siempre.
                      </p>
                      <PickupPass order={verifiedOrder} />
                    </>
                  ) : (
                    <p className="max-w-[36ch] text-[17px] leading-relaxed text-body">
                      {verifiedOrder.mode === "delivery"
                        ? `Tu pan de jamón llega el ${deliveryDate}${verifiedOrder.zoneName ? ` a ${verifiedOrder.zoneName}` : ""}.`
                        : `Tu pedido está confirmado para el ${deliveryDate}.`}
                    </p>
                  )}
                  <div className="flex w-full flex-col gap-3 pt-2">
                    {placed.ownedByMember ? (
                      <Link
                        href={verifiedOrder.mode === "pickup" ? "/mi-club/wallet" : "/mi-club/pedidos"}
                        className="lb-shine inline-flex w-full items-center justify-center rounded-full bg-gold px-9 py-[16px] text-[17px] font-semibold text-[#120e0a] transition hover:brightness-110"
                      >
                        {verifiedOrder.mode === "pickup" ? "Ver en mi Wallet" : "Ver mis pedidos"}
                      </Link>
                    ) : (
                      <>
                        {placed.orderUrl && <SaveOrderLink url={placed.orderUrl} />}
                        <SaveToClub token={placed.token} mode={verifiedOrder.mode} prefill={clubPrefill} />
                      </>
                    )}
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-3 rounded-full border border-[#1f9d55] px-9 py-[14px] text-[16px] font-semibold text-[#5fd08f] transition hover:bg-[rgba(31,157,85,0.12)]"
                    >
                      Enviar pedido por WhatsApp (opcional)
                    </a>
                    <Button variant="popGhost" size="popLg" className="w-full" onClick={startOver}>
                      Hacer otro pedido
                    </Button>
                  </div>
                </div>
              )}
              {step === "enviado" && placed && (
                <div className="flex flex-col items-center gap-5 pt-24 text-center">
                  <span className="text-gold">
                    <CheckCircle2 size={64} strokeWidth={1.5} />
                  </span>
                  <span className={cls.eyebrow}>Pedido {placed.code}</span>
                  <h1 className={cls.title}>{placed.ownedByMember ? "Tu pago está en revisión" : `¡Listo, ${placed.summary.name.split(" ")[0]}!`}</h1>
                  {placed.ownedByMember ? (
                    <>
                      <p className="max-w-[36ch] text-[17px] leading-relaxed text-body">
                        Registramos tu pedido para el {deliveryDate}. Te avisamos en Bodega Club cuando verifiquemos tu pago
                        {placed.summary.mode !== "delivery" ? " y tu pase de retiro aparecerá en tu Wallet." : "."}
                      </p>
                      <div className="flex w-full flex-col gap-3 pt-2">
                        <Link
                          href="/mi-club/pedidos"
                          className="lb-shine inline-flex w-full items-center justify-center rounded-full bg-gold px-9 py-[16px] text-[17px] font-semibold text-[#120e0a] transition hover:brightness-110"
                        >
                          Ver mis pedidos
                        </Link>
                        <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="text-[15px] font-semibold text-[#5fd08f] underline underline-offset-4">
                          ¿Prefieres enviarlo por WhatsApp con el capture?
                        </a>
                        <Button variant="popGhost" size="popLg" className="w-full" onClick={startOver}>
                          Hacer otro pedido
                        </Button>
                      </div>
                    </>
                  ) : (
                  <>
                  <p className="max-w-[36ch] text-[17px] leading-relaxed text-body">
                    {searchOutcome === "review"
                      ? `Recibimos tu pago; una persona lo revisará. Registramos tu pedido para el ${deliveryDate}: envíalo por WhatsApp con el capture del pago.`
                      : `Registramos tu pedido para el ${deliveryDate}. Envíalo por WhatsApp con el capture del pago; te confirmamos cuando lo verifiquemos.`}
                  </p>
                  {placed.orderUrl && placed.summary.mode !== "delivery" && (
                    <p className="max-w-[36ch] text-[15px] leading-relaxed text-label">
                      Guarda el enlace de tu pedido: ahí verás tu QR de retiro cuando validemos el pago.
                    </p>
                  )}
                  <div className="flex w-full flex-col gap-3 pt-2">
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="lb-shine inline-flex w-full items-center justify-center gap-3 rounded-full bg-[#1f9d55] px-9 py-[16px] text-[17px] font-semibold text-white shadow-[0_10px_30px_-10px_rgba(37,211,102,0.6)] transition hover:brightness-110"
                    >
                      Enviar pedido por WhatsApp
                    </a>
                    {placed.orderUrl && <SaveOrderLink url={placed.orderUrl} />}
                    <SaveToClub token={placed.token} mode={placed.summary.mode === "delivery" ? "delivery" : "pickup"} prefill={clubPrefill} />
                    <Button variant="pop" size="popLg" className="w-full" onClick={startOver}>
                      Hacer otro pedido
                    </Button>
                  </div>
                  </>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      {step === "catalogo" && !closed && <CartBar count={cart.count} subtotal={cart.subtotal} onOpen={openCart} />}

      <ClubAuthSheet
        open={clubOpen}
        onClose={() => setClubOpen(false)}
        prefill={clubPrefill}
        onAuthenticated={(who) => {
          setClubOpen(false);
          setGuestChosen(false);
          prefillFrom(who);
        }}
      />

      <ProductDialog
        target={dialog?.target ?? null}
        onClose={() => setDialog(null)}
        onConfirm={confirmDialog}
        maxQty={dialogMax}
        renderMedia={(target) => <BreadDialogMedia target={target} />}
        hideNote
      />
    </MotionConfig>
  );
}

/** Abre el enlace del pedido (para guardarlo o tenerlo a mano) y lo copia. */
function SaveOrderLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Sin portapapeles: queda el enlace para abrirlo.
    }
  };
  return (
    <div className="flex w-full flex-col gap-2 sm:flex-row">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-hair-div px-6 py-[14px] text-[16px] font-semibold text-cream transition hover:border-gold hover:text-gold"
      >
        <Link2 size={18} aria-hidden="true" /> Abrir enlace del pedido
      </a>
      <button
        type="button"
        onClick={() => void copy()}
        className="inline-flex flex-1 items-center justify-center rounded-full border border-hair-div px-6 py-[14px] text-[16px] font-semibold text-cream transition hover:border-gold hover:text-gold"
      >
        {copied ? "¡Enlace copiado!" : "Copiar enlace"}
      </button>
    </div>
  );
}
