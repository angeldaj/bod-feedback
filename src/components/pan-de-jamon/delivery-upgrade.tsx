"use client";

import { useState } from "react";
import { Bike, Clock, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandTextArea } from "@/components/satisfaccion/brand-field";
import { formatUsd } from "@/components/pedidos/format";
import { cls, StepHeader } from "@/components/pedidos/shared";
import { PedidosApiError } from "@/lib/pedidos-api";
import { confirmHamBreadDelivery, type PublicHamBreadOrder } from "@/lib/pan-de-jamon-api";
import { Picker } from "./ham-bread-fields";
import { HourChoice } from "./hour-choice";
import { atHour } from "./when";

const MIN_ADDRESS = 8;
const MAX_ADDRESS = 300;

/** Debajo del QR de retiro: ofrecer que se lo lleven, o cómo va ese pago (la-bodega-api spec 209). */
export function DeliveryUpgradeCard({ order, gone, onOpen }: { order: PublicHamBreadOrder; gone: boolean; onOpen: () => void }) {
  const upgrade = order.deliveryUpgrade;
  if (!upgrade) {
    if (!gone) return null;
    return <Notice>Ya no podemos llevarte este pedido. Puedes retirarlo con tu QR.</Notice>;
  }
  if (upgrade.state === "searching" || upgrade.state === "in_review") {
    return (
      <Notice>
        <strong className="text-cream">Estamos verificando el pago de tu delivery.</strong> No transfieras otra vez. Mientras tanto, tu pedido
        sigue siendo de retiro.
      </Notice>
    );
  }
  if (upgrade.state === "verified") return null;
  const paying = upgrade.state === "awaiting_payment";
  return (
    <div className={`${cls.panel} flex w-full flex-col gap-4 p-5 text-left`}>
      <div className="flex items-start gap-3">
        <Bike size={24} className="mt-0.5 shrink-0 text-gold" aria-hidden="true" />
        <div className="flex flex-col gap-1">
          <h2 className="m-0 text-[18px] font-semibold text-cream">{paying ? "Te falta pagar el delivery" : "¿Prefieres que te lo llevemos?"}</h2>
          <p className="m-0 text-[16px] leading-relaxed text-body">
            {paying ? "Mientras no lo pagues, tu pedido sigue siendo de retiro." : "Pagas solo el envío, según tu zona."}
          </p>
        </div>
      </div>
      <Button variant="popGhost" size="popMd" className="w-full" onClick={onOpen}>
        {paying ? "Continuar con el pago" : "Quiero delivery"}
      </Button>
    </div>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className={`${cls.panel} flex w-full items-start gap-3 p-5 text-left`}>
      <Clock size={22} className="mt-0.5 shrink-0 text-gold" aria-hidden="true" />
      <p className="m-0 text-[16px] leading-relaxed text-body">{children}</p>
    </div>
  );
}

/** Zona, dirección y hora. Al confirmar se fija el monto y empiezan los 15 minutos. */
export function DeliveryUpgradeForm({
  order,
  token,
  notice,
  onConfirmed,
  onRefresh,
  onBack,
}: {
  order: PublicHamBreadOrder;
  token: string;
  /** Por qué volvió aquí. */
  notice: string | null;
  onConfirmed: (order: PublicHamBreadOrder) => void;
  /** Cambiaron las zonas o las horas: hay que consultarlas otra vez. */
  onRefresh: () => void;
  onBack: () => void;
}) {
  const upgrade = order.deliveryUpgrade!;
  const [zoneId, setZoneId] = useState(upgrade.zoneId ?? "");
  const [address, setAddress] = useState(upgrade.address ?? "");
  const [hour, setHour] = useState(upgrade.scheduledHour);
  const [changing, setChanging] = useState(upgrade.scheduledHour !== null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<{ zone?: string; address?: string; hour?: string; form?: string }>({});

  const zone = upgrade.zones.find(({ id }) => id === zoneId);
  const picksHour = !upgrade.keepsHour || changing;
  const canChange = upgrade.hours.some(({ status }) => status === "open");
  const current = order.asap || order.scheduledHour === null ? "lo antes posible" : atHour(order.scheduledHour);

  const confirm = async () => {
    const open = upgrade.hours.some((option) => option.hour === hour && option.status === "open");
    const found = {
      zone: zone ? undefined : "Elige tu zona.",
      address: address.trim().length < MIN_ADDRESS ? "Escribe la dirección exacta con un punto de referencia." : undefined,
      hour: picksHour && !open ? "Elige a qué hora te lo llevamos." : undefined,
    };
    setErrors(found);
    if (!zone || found.address || found.hour) return;
    setBusy(true);
    try {
      onConfirmed(
        await confirmHamBreadDelivery(token, {
          zoneId: zone.id,
          address: address.trim(),
          scheduledHour: picksHour && hour !== null ? hour : undefined,
        }),
      );
    } catch (error) {
      const known = error instanceof PedidosApiError && error.status < 500;
      const message = known ? error.message : "No pudimos confirmar tu delivery. Revisa tu conexión e intenta de nuevo.";
      if (known && error.code === "HOUR_UNAVAILABLE") {
        setHour(null);
        setErrors({ hour: message });
      } else setErrors({ form: message });
      if (known) onRefresh();
      setBusy(false);
    }
  };

  return (
    <form
      noValidate
      className="flex flex-col gap-6 text-left"
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) void confirm();
      }}
    >
      <StepHeader eyebrow={`Pedido ${order.code}`} title="Te lo llevamos" onBack={onBack} />
      {notice && (
        <p role="alert" className="m-0 rounded-[16px] border border-coral px-4 py-3 text-[16px] leading-snug text-cream">
          {notice}
        </p>
      )}
      <Picker
        id="zona-delivery"
        label="Zona"
        placeholder="Elige tu zona"
        value={zone ? zoneId : ""}
        options={upgrade.zones.map(({ id, name, priceUsd }) => ({ value: id, label: `${name} · ${formatUsd(priceUsd)}` }))}
        onChange={setZoneId}
        error={errors.zone}
      />
      <BrandTextArea
        label="Dirección exacta"
        value={address}
        onChange={setAddress}
        maxLength={MAX_ADDRESS}
        placeholder="Calle, edificio o casa, piso, y un punto de referencia"
        rows={3}
        error={errors.address}
      />
      {picksHour ? (
        <div className="flex flex-col gap-2">
          <HourChoice
            when={{ kind: "later", date: order.scheduledDate ?? "", hour, asap: false }}
            onWhen={(when) => setHour(when.hour)}
            slots={{ asap: false, hours: upgrade.hours }}
            failed={false}
            onRetry={onRefresh}
            hasCart
            whatsapp=""
            error={errors.hour ?? null}
          />
          {upgrade.keepsHour && (
            <TextButton
              onClick={() => {
                setChanging(false);
                setHour(null);
              }}
            >
              Dejar la hora que tenía
            </TextButton>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          <span className={cls.label}>Hora</span>
          <p className="m-0 text-[17px] text-cream">Sale {current}, como lo pediste.</p>
          {canChange && <TextButton onClick={() => setChanging(true)}>Elegir otra hora</TextButton>}
        </div>
      )}
      <div className={`${cls.panel} flex flex-col gap-3 p-5`}>
        <div className="flex items-end justify-between">
          <span className={cls.label}>Envío</span>
          <span className="font-serif text-[30px] font-semibold leading-none text-gold-accent">{zone ? formatUsd(zone.priceUsd) : "–"}</span>
        </div>
        <p className="m-0 text-[15px] leading-relaxed text-body">
          Tienes 15 minutos para pagarlo. Una vez pagado, tu pedido pasa a delivery y no se puede volver a retiro.
        </p>
      </div>
      {errors.form && (
        <p role="alert" className={cls.error}>
          {errors.form}
        </p>
      )}
      <Button type="submit" variant="pop" size="popLg" className="w-full" disabled={busy}>
        {busy && <LoaderCircle size={20} className="animate-spin" aria-hidden="true" />}
        {busy ? "Confirmando…" : "Continuar al pago"}
      </Button>
    </form>
  );
}

function TextButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="min-h-11 self-start text-[16px] font-semibold text-gold underline underline-offset-4">
      {children}
    </button>
  );
}
