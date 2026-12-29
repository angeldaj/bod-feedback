"use client";

import { useState } from "react";
import QRCode from "react-qr-code";
import { Check, Copy, MapPin, Sun } from "lucide-react";
import type { MemberPickupPass } from "@/lib/pan-de-jamon-api";
import { formatDeliverySlot } from "@/components/pan-de-jamon/when";

/**
 * Pase de retiro del pan de jamón en la Wallet (la-bodega-api spec 194): el
 * mismo QR y código de la 193, que la caja escanea o teclea. Módulos oscuros
 * sobre crema, que es lo que mejor leen cámaras y lectores.
 */
export function PickupPassCard({ pass }: { pass: MemberPickupPass }) {
  return (
    <section id={`pase-${pass.orderId}`} className="tile" aria-label={`Pase de retiro del pedido ${pass.code}`} style={{ display: "grid", justifyItems: "center", gap: 14, scrollMarginTop: 96 }}>
      <div style={{ justifySelf: "stretch", display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline" }}>
        <h2 style={{ margin: 0 }}>Pan de jamón</h2>
        <small className="muted tab-nums">{pass.code}</small>
      </div>
      {pass.qrUrl ? (
        <div style={{ borderRadius: 18, background: "#f7f2e7", padding: 14, lineHeight: 0 }}>
          <QRCode value={pass.qrUrl} size={200} level="M" bgColor="#f7f2e7" fgColor="#16110c" title={`QR de retiro del pedido ${pass.code}`} />
        </div>
      ) : null}
      {pass.pickupCode && <PassCode code={pass.pickupCode} />}
      <p className="muted-sm" style={{ display: "flex", alignItems: "center", gap: 6, margin: 0 }}>
        <Sun size={15} aria-hidden="true" /> Sube el brillo de tu teléfono al mostrarlo en caja.
      </p>
      <div style={{ justifySelf: "stretch", borderTop: "1px solid var(--div)", paddingTop: 12, display: "grid", gap: 4 }}>
        <span style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
          <MapPin size={17} aria-hidden="true" style={{ marginTop: 2, flex: "none" }} />
          <span>
            Retira en <b>{pass.storeName}</b>
            {pass.storeAddress && <small className="muted" style={{ display: "block" }}>{pass.storeAddress}</small>}
          </span>
        </span>
        {pass.scheduledDate && <small className="muted" style={{ paddingLeft: 25 }}>{pass.scheduledHour === null ? "Desde el" : "Para el"} {formatDeliverySlot(pass.scheduledDate, pass.scheduledHour, pass.asap)}</small>}
        <ul style={{ listStyle: "none", margin: "6px 0 0", padding: "0 0 0 25px" }}>
          {pass.items.map((item) => (
            <li key={item.name}>
              {item.quantity} × {item.name}
            </li>
          ))}
        </ul>
      </div>
      {/* Ahí mismo puede pedir que se lo lleven (la-bodega-api spec 209). */}
      {pass.qrUrl && (
        <a href={pass.qrUrl} className="btn btn-ghost btn-sm">
          Abrir mi pedido
        </a>
      )}
    </section>
  );
}

function PassCode({ code }: { code: string }) {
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
    <div style={{ display: "grid", justifyItems: "center", gap: 2 }}>
      <small className="muted">O da este código en caja</small>
      <button
        type="button"
        onClick={() => void copy()}
        aria-label={`Copiar el código de retiro ${code}`}
        style={{ display: "flex", alignItems: "center", gap: 10, background: "none", border: 0, color: "inherit", fontFamily: "ui-monospace, monospace", fontSize: 28, fontWeight: 600, letterSpacing: "0.16em", cursor: "pointer", minHeight: 44 }}
      >
        {code}
        {copied ? <Check size={20} aria-hidden="true" /> : <Copy size={20} aria-hidden="true" />}
      </button>
    </div>
  );
}
