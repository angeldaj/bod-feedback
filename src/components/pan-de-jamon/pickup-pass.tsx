"use client";

import { useState } from "react";
import QRCode from "react-qr-code";
import { Check, Copy, MapPin, Sun } from "lucide-react";
import type { PublicHamBreadOrder } from "@/lib/pan-de-jamon-api";
import { cls } from "@/components/pedidos/shared";
import { formatDeliverySlot } from "./when";

/**
 * Pase de retiro (spec 193): el QR que se escanea en caja y, debajo, el código
 * para dictarlo o teclearlo si no se puede escanear. Módulos oscuros sobre
 * crema: es lo que mejor leen cámaras y lectores.
 */
export function PickupPass({ order }: { order: PublicHamBreadOrder }) {
  if (!order.qr) return null;
  return (
    <div className={`${cls.panel} flex w-full flex-col items-center gap-5 px-5 py-6`}>
      <div className="rounded-[18px] bg-[#f7f2e7] p-4 leading-none shadow-[0_18px_40px_-18px_rgba(0,0,0,0.6)]">
        <QRCode value={order.qr.url} size={220} level="M" bgColor="#f7f2e7" fgColor="#16110c" title={`QR de retiro del pedido ${order.code}`} />
      </div>
      {order.qr.code && <PickupCode code={order.qr.code} />}
      <p className="flex items-center gap-2 text-[14px] text-label">
        <Sun size={16} aria-hidden="true" /> Sube el brillo de tu teléfono al mostrarlo en caja.
      </p>
      <dl className="flex w-full flex-col gap-1 border-t border-hair-div pt-4 text-left">
        <div className="flex items-start gap-2 text-[16px] text-cream">
          <MapPin size={18} className="mt-0.5 shrink-0 text-gold" aria-hidden="true" />
          <span>
            Retira en <strong>{order.storeName}</strong>
            {order.storeAddress && <span className="block text-[14px] text-body">{order.storeAddress}</span>}
          </span>
        </div>
        {order.scheduledDate && (
          <p className="m-0 pl-[26px] text-[15px] text-body">{order.scheduledHour === null ? "Desde el" : "Para el"} {formatDeliverySlot(order.scheduledDate, order.scheduledHour, order.asap)}</p>
        )}
        <ul className="m-0 mt-2 list-none pl-[26px] text-[15px] text-body">
          {order.items.map((item) => (
            <li key={item.name}>
              {item.quantity} × {item.name}
            </li>
          ))}
        </ul>
      </dl>
    </div>
  );
}

function PickupCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Sin portapapeles: el código sigue visible.
    }
  };
  return (
    <div className="flex flex-col items-center gap-1">
      <span className={cls.label}>O da este código en caja</span>
      <button
        type="button"
        onClick={() => void copy()}
        aria-label={`Copiar el código de retiro ${code}`}
        className="flex items-center gap-3 rounded-[14px] px-3 py-1 font-mono text-[30px] font-semibold tracking-[0.18em] text-cream transition-colors hover:text-gold"
      >
        {code}
        {copied ? <Check size={20} className="text-gold" /> : <Copy size={20} className="text-label" />}
      </button>
    </div>
  );
}
