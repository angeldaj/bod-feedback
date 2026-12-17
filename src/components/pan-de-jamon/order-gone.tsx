import type { ReactNode } from "react";
import { TimerOff, XCircle } from "lucide-react";
import { whatsappUrl } from "@/components/pedidos/format";
import { cls } from "@/components/pedidos/shared";

/** El pedido venció sin pago, o lo cancelaron (la-bodega-api spec 196). */
export function OrderGone({
  reason,
  code,
  whatsapp,
  children,
}: {
  reason: "expired" | "cancelled";
  code: string;
  /** Número del local; sin él se deja el texto sin enlace. */
  whatsapp: string | null;
  /** Botón para volver a pedir. */
  children: ReactNode;
}) {
  const expired = reason === "expired";
  const Icon = expired ? TimerOff : XCircle;
  return (
    <div className="flex w-full flex-col items-center gap-5 pt-16 text-center">
      <span className="text-coral">
        <Icon size={56} strokeWidth={1.5} aria-hidden="true" />
      </span>
      <span className={cls.eyebrow}>Pedido {code}</span>
      <h1 className={cls.title}>{expired ? "Se acabó el tiempo" : "Pedido cancelado"}</h1>
      <p className="m-0 max-w-[34ch] text-[17px] leading-relaxed text-body">
        {expired ? "Tu pedido se eliminó porque no se registró el pago. " : "Este pedido ya no está activo. "}
        <strong className="text-cream">No transfieras.</strong>
      </p>
      {children}
      <p className="m-0 text-[16px] text-body">
        {whatsapp ? (
          <a
            href={whatsappUrl(whatsapp, `Hola, pagué el pedido ${code} de pan de jamón pero no quedó registrado.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center font-semibold text-gold underline underline-offset-4"
          >
            Si ya pagaste, escríbenos por WhatsApp
          </a>
        ) : (
          "Si ya pagaste, escríbenos por WhatsApp con el código de tu pedido."
        )}
      </p>
    </div>
  );
}
