"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "motion/react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  fetchDeliveryZones,
  fetchPaymentInfo,
  PedidosApiError,
  type CreatedOrder,
  type DeliveryZone,
  type PaymentInfo,
  type Product,
} from "@/lib/pedidos-api";
import { createHamBreadOrder, fetchHamBreadHome, fetchHamBreadProducts, type HamBreadHome } from "@/lib/pan-de-jamon-api";
import { useCart, type CartItem } from "@/components/pedidos/use-cart";
import { buildWhatsappMessage, whatsappUrl, type OrderSummary } from "@/components/pedidos/format";
import { ProductDialog, type DialogTarget } from "@/components/pedidos/product-dialog";
import { CartBar } from "@/components/pedidos/cart-bar";
import { CartView } from "@/components/pedidos/cart-view";
import { CheckoutForm, initialCheckout, type CheckoutData } from "@/components/pedidos/checkout-form";
import { PaymentView } from "@/components/pedidos/payment-view";
import { cls } from "@/components/pedidos/shared";
import {
  CustomerIdField,
  customerIdDigits,
  customerIdError,
  DeliveryDateField,
  formatDeliveryDate,
  PayerFields,
} from "./ham-bread-fields";
import { BreadDialogMedia, BreadThumb } from "./bread-media";
import { ChristmasCatalog } from "./christmas-catalog";
import "./navidad.css";

type Step = "catalogo" | "carrito" | "datos" | "pago" | "enviado";

type StoreData = { products: Product[]; zones: DeliveryZone[]; payment: PaymentInfo | null };

const EMPTY: StoreData = { products: [], zones: [], payment: null };
const MIN_REFERENCE_DIGITS = 6;

async function loadStoreData(id: string): Promise<StoreData> {
  const [products, zones, payment] = await Promise.all([fetchHamBreadProducts(id), fetchDeliveryZones(id), fetchPaymentInfo(id)]);
  return { products, zones, payment };
}

/** Tienda de pan de jamón: el flujo de `/pedidos` con fecha de entrega y pago obligatorio. */
export function PanDeJamonExperience() {
  const reduce = useReducedMotion();
  const [home, setHome] = useState<HamBreadHome | null>(null);
  const [pickupStoreId, setPickupStoreId] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<CheckoutData>(initialCheckout);
  const stores = home?.stores;
  // Igual que en pedidos: el delivery sale del local que lo hace.
  const deliveryStore = stores?.find((s) => s.deliveryEnabled) ?? null;
  const pickupStores = useMemo(() => stores?.filter((s) => s.pickupEnabled) ?? [], [stores]);
  const pickupStore = pickupStores.find((s) => s.id === pickupStoreId) ?? null;
  const store = checkout.mode === "delivery" ? deliveryStore : pickupStore;
  const storeId = store?.id ?? null;
  const cart = useCart({ storageKey: "labodega-pan-de-jamon" });
  const [step, setStep] = useState<Step>("catalogo");
  const [loaded, setLoaded] = useState<Record<string, StoreData>>({});
  const data = (storeId && loaded[storeId]) || EMPTY;
  const loading = !storeId || !loaded[storeId];
  const [loadError, setLoadError] = useState(false);
  const [date, setDate] = useState("");
  const [dateError, setDateError] = useState<string | null>(null);
  const [reference, setReference] = useState("");
  const [payerBank, setPayerBank] = useState("");
  const [payerPhone, setPayerPhone] = useState("");
  const [customerIdType, setCustomerIdType] = useState<"V" | "E">("V");
  const [customerIdNumber, setCustomerIdNumber] = useState("");
  const [customerIdProblem, setCustomerIdProblem] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedOrder | null>(null);
  const [sentItems, setSentItems] = useState<CartItem[]>([]);
  const [dialog, setDialog] = useState<{ target: DialogTarget; product?: Product; line?: CartItem } | null>(null);

  useEffect(() => {
    let alive = true;
    fetchHamBreadHome()
      .then((next) => {
        if (!alive) return;
        setHome(next);
        setPickupStoreId(next.stores.find((s) => s.pickupEnabled)?.id ?? null);
        if (!next.stores.some((s) => s.deliveryEnabled)) setCheckout((current) => ({ ...current, mode: "retiro" }));
      })
      .catch(() => {
        if (alive) setLoadError(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!storeId || !loading) return;
    let alive = true;
    loadStoreData(storeId)
      .then((next) => {
        if (alive) setLoaded((current) => ({ ...current, [storeId]: next }));
      })
      .catch(() => {
        if (alive) setLoadError(true);
      });
    return () => {
      alive = false;
    };
  }, [storeId, loading]);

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
    const orderable = new Set(data.products.filter((p) => !p.soldOut).map((p) => p.id));
    return new Set(cart.items.map((i) => i.productId).filter((id) => !orderable.has(id)));
  }, [cart.items, data.products, loading]);

  const order = useMemo<Omit<OrderSummary, "reference">>(() => {
    const zone = data.zones.find((z) => z.id === checkout.zoneId);
    const deliveryFee = checkout.mode === "delivery" ? (zone?.price ?? 0) : 0;
    const rate = data.payment?.rate ?? 0;
    const total = cart.subtotal + deliveryFee;
    return {
      code: created?.code,
      name: checkout.name.trim(),
      phone: checkout.phone.trim(),
      mode: checkout.mode,
      zone,
      address: checkout.address.trim(),
      store: { name: store?.name ?? "", address: store?.address ?? "" },
      items: created ? sentItems : cart.items,
      subtotal: created?.subtotalUsd ?? cart.subtotal,
      deliveryFee: created?.deliveryFeeUsd ?? deliveryFee,
      total: created?.totalUsd ?? total,
      totalBs: created?.totalBs ?? Math.round(total * rate * 100) / 100,
      rate: created?.rate ?? rate,
      deliveryDate: date ? formatDeliveryDate(date) : undefined,
    };
  }, [checkout, data, cart.items, cart.subtotal, store, created, sentItems, date]);

  const openProduct = (product: Product) => setDialog({ product, target: { ...product, quantity: 1, note: "", editing: false } });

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

  const confirmOrder = async () => {
    if (!store) return;
    const digits = reference.replace(/\s/g, "");
    if (!/^\d+$/.test(digits) || digits.length < MIN_REFERENCE_DIGITS) {
      setSubmitError(`Escribe la referencia del pago: solo números, al menos ${MIN_REFERENCE_DIGITS}.`);
      return;
    }
    if (!payerBank) {
      setSubmitError("Elige el banco desde el que pagaste.");
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = await createHamBreadOrder({
        storeId: store.id,
        mode: checkout.mode === "delivery" ? "delivery" : "pickup",
        customerName: checkout.name.trim(),
        customerPhone: checkout.phone.trim(),
        zoneId: checkout.mode === "delivery" ? checkout.zoneId : undefined,
        address: checkout.mode === "delivery" ? checkout.address.trim() : undefined,
        scheduledDate: date,
        paymentReference: digits,
        payerBank,
        payerPhone: payerPhone.trim() || undefined,
        customerIdType,
        customerIdNumber: customerIdDigits(customerIdNumber),
        items: cart.items.map((i) => ({ productId: i.productId, quantity: i.quantity, note: i.note || undefined })),
      });
      setSentItems(cart.items);
      setCreated(result);
      cart.clear();
      go("enviado");
    } catch (error) {
      if (error instanceof PedidosApiError && error.status === 409) {
        // Se agotó algo o se cerró la fecha mientras pagabas: se refresca todo.
        setSubmitError(`${error.message} Ya pagaste: no vuelvas a transferir, revisa tu pedido.`);
        const id = store.id;
        await Promise.all([fetchHamBreadHome(), loadStoreData(id)])
          .then(([nextHome, next]) => {
            setHome(nextHome);
            if (!nextHome.dates.includes(date)) setDate("");
            setLoaded((current) => ({ ...current, [id]: next }));
          })
          .catch(() => undefined);
        setTimeout(() => go("carrito"), 3500);
      } else {
        setSubmitError(
          error instanceof PedidosApiError && error.status < 500
            ? error.message
            : "No pudimos registrar tu pedido. Revisa tu conexión e intenta de nuevo; no vuelvas a transferir.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const startOver = () => {
    setReference("");
    setCreated(null);
    setSentItems([]);
    setSubmitError(null);
    go("catalogo");
  };

  const whatsappHref = data.payment
    ? whatsappUrl(data.payment.whatsapp || store?.whatsapp || "", buildWhatsappMessage({ ...order, reference }))
    : "#";

  // Cerrada la temporada, el pedido ya enviado se sigue mostrando.
  const closed = home !== null && step !== "enviado" && (!home.open || home.stores.length === 0);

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
            {/* Se cerró mientras pagaba: no puede quedarse sin saber qué hacer con su pago. */}
            {submitError && data.payment && (
              <a
                href={whatsappUrl(data.payment.whatsapp, `Hola, hice un pago móvil para un pan de jamón y no pude registrar el pedido. Ref: ${reference}`)}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-gold underline underline-offset-4"
              >
                Si ya transferiste, escríbenos por WhatsApp
              </a>
            )}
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
              {step === "catalogo" && (
                <ChristmasCatalog
                  products={data.products}
                  cart={cart.items}
                  cartCount={cart.count}
                  loading={loading}
                  onSelect={openProduct}
                  onOpenCart={() => go("carrito")}
                />
              )}
              {step === "carrito" && (
                <CartView
                  items={cart.items}
                  subtotal={cart.subtotal}
                  unavailable={unavailable}
                  onBack={() => go("catalogo")}
                  onEdit={openLine}
                  onQuantity={(item, q) => cart.update(item.lineId, q, item.note)}
                  onRemove={(item) => cart.remove(item.lineId)}
                  onContinue={() => go("datos")}
                  thumbnail={(item) => <BreadThumb name={item.name} />}
                />
              )}
              {step === "datos" && home && (
                <CheckoutForm
                  data={checkout}
                  onChange={setCheckout}
                  zones={(deliveryStore && loaded[deliveryStore.id]?.zones) || []}
                  canDeliver={!!deliveryStore}
                  pickupStores={pickupStores}
                  pickupStore={pickupStore}
                  onPickupStore={setPickupStoreId}
                  loading={loading}
                  unavailableCount={cart.items.filter((i) => unavailable.has(i.productId)).length}
                  onBack={() => go("carrito")}
                  onContinue={() => go("pago")}
                  validateExtra={() => {
                    setDateError(date ? null : "Elige la fecha de entrega.");
                    const idProblem = customerIdError(customerIdNumber);
                    setCustomerIdProblem(idProblem);
                    return !!date && !idProblem;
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
                  <DeliveryDateField
                    dates={home.dates}
                    value={date}
                    onChange={(value) => {
                      setDate(value);
                      setDateError(null);
                    }}
                    error={dateError}
                  />
                </CheckoutForm>
              )}
              {step === "pago" && data.payment && (
                <PaymentView
                  order={order}
                  payment={data.payment}
                  reference={reference}
                  onReference={setReference}
                  referenceLabel="Referencia del pago"
                  referencePlaceholder="Al menos los últimos 6 dígitos"
                  requiresAccount
                  onBack={() => go("datos")}
                  onConfirm={() => void confirmOrder()}
                  submitting={submitting}
                  error={submitError}
                >
                  <PayerFields bank={payerBank} onBank={setPayerBank} phone={payerPhone} onPhone={setPayerPhone} />
                </PaymentView>
              )}
              {step === "enviado" && created && (
                <div className="flex flex-col items-center gap-5 pt-24 text-center">
                  <span className="text-gold">
                    <CheckCircle2 size={64} strokeWidth={1.5} />
                  </span>
                  <span className={cls.eyebrow}>Pedido {created.code}</span>
                  <h1 className={cls.title}>¡Listo, {order.name.split(" ")[0]}!</h1>
                  <p className="max-w-[36ch] text-[17px] leading-relaxed text-body">
                    Registramos tu pedido para el {order.deliveryDate}. Envíalo por WhatsApp con el capture del pago; te
                    confirmamos cuando lo verifiquemos.
                  </p>
                  <div className="flex w-full flex-col gap-3 pt-2">
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="lb-shine inline-flex w-full items-center justify-center gap-3 rounded-full bg-[#1f9d55] px-9 py-[16px] text-[17px] font-semibold text-white shadow-[0_10px_30px_-10px_rgba(37,211,102,0.6)] transition hover:brightness-110"
                    >
                      Enviar pedido por WhatsApp
                    </a>
                    <Button variant="pop" size="popLg" className="w-full" onClick={startOver}>
                      Hacer otro pedido
                    </Button>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      {step === "catalogo" && !closed && <CartBar count={cart.count} subtotal={cart.subtotal} onOpen={() => go("carrito")} />}

      <ProductDialog
        target={dialog?.target ?? null}
        onClose={() => setDialog(null)}
        onConfirm={confirmDialog}
        renderMedia={(target) => <BreadDialogMedia target={target} />}
        hideNote
      />
    </MotionConfig>
  );
}
