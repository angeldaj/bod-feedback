"use client";

import { useState } from "react";
import { Bike, CalendarDays, Check, Clock, Store as StoreIcon, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChipGroup } from "@/components/satisfaccion/chip-group";
import type { HamBreadHome, HamBreadSlot, HamBreadSlots } from "@/lib/pan-de-jamon-api";
import type { Store } from "@/lib/pedidos-api";
import { MODE_ICONS, MODES, PickupStoreChoice, type CheckoutData } from "@/components/pedidos/checkout-form";
import { cls } from "@/components/pedidos/shared";
import { Picker } from "./ham-bread-fields";
import { HourChoice } from "./hour-choice";
import { atHour, dateOf, formatDeliveryDate, formatDeliverySlot, laterDates, slotIsOpen, slotOf, type When } from "./when";

type Mode = CheckoutData["mode"];

/** Lo primero de la tienda (la-bodega-api spec 196): para cuándo, y si se retira o se lleva. */
export function WhenStep({
  home,
  when,
  onWhen,
  todayBlocked,
  slots,
  slotsFailed,
  onRetrySlots,
  hasCart,
  whatsapp,
  mode,
  onMode,
  canDeliver,
  pickupStores,
  pickupStore,
  onPickupStore,
  peak,
  notice,
  onContinue,
}: {
  home: HamBreadHome;
  when: When;
  onWhen: (when: When) => void;
  /** Por qué no se puede pedir para hoy. */
  todayBlocked: string | null;
  /** Horas en que cabe el carrito; `null` mientras se consultan. */
  slots: HamBreadSlots | null;
  slotsFailed: boolean;
  onRetrySlots: () => void;
  hasCart: boolean;
  /** Del local elegido, por si no cabe en ninguna hora. */
  whatsapp: string;
  mode: Mode;
  onMode: (mode: Mode) => void;
  canDeliver: boolean;
  /** Los del día elegido: en día pico, uno solo. */
  pickupStores: Store[];
  pickupStore: Store | null;
  onPickupStore: (id: string) => void;
  peak: boolean;
  /** Por qué se volvió a este paso. */
  notice: string | null;
  onContinue: () => void;
}) {
  const [tried, setTried] = useState(false);
  const later = laterDates(home);
  const modes = [...(canDeliver ? [MODES.delivery] : []), ...(pickupStores.length > 0 ? [MODES.retiro] : [])];
  const slot = slotOf(when, home);
  const placeReady = mode === "delivery" ? canDeliver : pickupStore !== null;
  const slotReady = slot !== null && slots !== null && slotIsOpen(slots, slot);
  const ready = slotReady && placeReady && !(when.kind === "today" && todayBlocked);

  const checking = dateOf(when, home) !== null && placeReady && !slots && !slotsFailed;

  const submit = () => {
    setTried(true);
    if (ready) onContinue();
  };

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-7 pt-10">
      <header className="flex flex-col gap-1">
        <span className={cls.eyebrow}>Pan de jamón · La Bodega</span>
        <h1 className={cls.title}>¿Para cuándo lo quieres?</h1>
      </header>

      {notice && (
        <p role="alert" className="m-0 rounded-[16px] border border-coral px-4 py-3 text-[16px] leading-snug text-cream">
          {notice}
        </p>
      )}

      <div role="radiogroup" aria-label="Para cuándo" className="grid grid-cols-2 gap-3">
        <KindCard
          icon={Clock}
          title="Hoy"
          hint={todayBlocked ?? "Lo antes posible o a la hora que elijas"}
          selected={when.kind === "today"}
          disabled={todayBlocked !== null}
          onSelect={() => when.kind !== "today" && onWhen({ ...when, kind: "today", hour: null, asap: false })}
        />
        <KindCard
          icon={CalendarDays}
          title="Otro día"
          hint={later.length > 0 ? "Elige la fecha y la hora" : "No quedan más días"}
          selected={when.kind === "later"}
          disabled={later.length === 0}
          onSelect={() => when.kind !== "later" && onWhen({ ...when, kind: "later", hour: null, asap: false })}
        />
      </div>
      {tried && when.kind === null && (
        <p role="alert" className={`${cls.error} -mt-4`}>
          Elige si lo quieres para hoy o para otro día.
        </p>
      )}

      {when.kind === "later" && (
        <Picker
          id="fecha-entrega"
          label="¿Qué día?"
          placeholder="Elige la fecha"
          value={when.date}
          options={later.map((date) => ({ value: date, label: formatDeliveryDate(date) }))}
          onChange={(date) => onWhen({ ...when, date })}
          error={tried && !when.date ? "Elige la fecha." : null}
        />
      )}

      {when.kind !== null && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <span className={cls.label}>¿Cómo lo quieres?</span>
            <ChipGroup
              variant="branch"
              ariaLabel="Modalidad de entrega"
              options={modes}
              icons={MODE_ICONS}
              value={MODES[mode]}
              onSelect={(label) => onMode(label === MODES.delivery ? "delivery" : "retiro")}
            />
          </div>
          {mode === "retiro" && (
            <>
              <PickupStoreChoice stores={pickupStores} store={pickupStore} onStore={onPickupStore} />
              {peak && pickupStore && (
                <p className="m-0 -mt-2 text-[15px] leading-snug text-body">Ese día el retiro es solo en {pickupStore.name}.</p>
              )}
              {tried && !pickupStore && (
                <p role="alert" className={cls.error}>
                  {pickupStores.length > 0 ? "Elige el local donde lo retiras." : "Ese día no hay retiro en local. Elige delivery u otro día."}
                </p>
              )}
            </>
          )}
        </div>
      )}

      {dateOf(when, home) && placeReady && (
        <HourChoice
          when={when}
          onWhen={onWhen}
          slots={slots}
          failed={slotsFailed}
          onRetry={onRetrySlots}
          hasCart={hasCart}
          whatsapp={whatsapp}
          error={tried && slots && !slotReady ? "Elige la hora." : null}
        />
      )}

      <Button variant="pop" size="popLg" className="w-full" onClick={submit} disabled={checking}>
        {checking ? "Consultando las horas…" : "Continuar"}
      </Button>
    </div>
  );
}

function KindCard({
  icon: Icon,
  title,
  hint,
  selected,
  disabled,
  onSelect,
}: {
  icon: LucideIcon;
  title: string;
  hint: string;
  selected: boolean;
  disabled: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={`relative flex min-h-[132px] flex-col justify-between gap-3 rounded-[22px] border px-4 py-4 text-left transition-colors disabled:cursor-not-allowed ${
        selected ? "border-gold bg-[rgba(217,169,74,0.12)]" : "border-hair-div hover:border-hair-chip"
      }`}
    >
      <Icon size={26} strokeWidth={1.7} className={disabled ? "text-label" : "text-gold"} aria-hidden="true" />
      {selected && <Check size={20} className="absolute top-4 right-4 text-gold" aria-hidden="true" />}
      <span className="flex flex-col gap-0.5">
        <span className={`text-[24px] font-semibold leading-none ${disabled ? "text-muted-ink" : "text-cream"}`}>{title}</span>
        <span className="text-[14px] leading-snug text-muted-ink">{hint}</span>
      </span>
    </button>
  );
}

/** Lo elegido, a la vista en los pasos siguientes y con un toque para cambiarlo. */
export function WhenSummary({
  slot,
  today,
  mode,
  store,
  onChange,
}: {
  slot: HamBreadSlot;
  today: string;
  mode: Mode;
  store: Store | null;
  onChange: () => void;
}) {
  const Icon = mode === "delivery" ? Bike : StoreIcon;
  const when =
    slot.date !== today
      ? `Para el ${formatDeliverySlot(slot.date, slot.hour)}`
      : slot.asap || slot.hour === null
        ? "Para hoy, lo antes posible"
        : `Para hoy ${atHour(slot.hour)}`;
  return (
    <div className="flex w-full items-center gap-3 rounded-[18px] border border-hair-div bg-[rgba(10,26,20,0.45)] px-4 py-2.5 text-left">
      <Icon size={20} className="shrink-0 text-gold" aria-hidden="true" />
      <span className="min-w-0 flex-1 text-[16px] leading-tight text-cream">
        {when}
        <span className="block text-[14px] text-muted-ink">{mode === "delivery" ? "Delivery" : `Retiro en ${store?.name ?? "el local"}`}</span>
      </span>
      <button
        type="button"
        onClick={onChange}
        className="min-h-11 shrink-0 px-1 text-[15px] font-semibold text-gold underline underline-offset-4"
      >
        Cambiar
      </button>
    </div>
  );
}
