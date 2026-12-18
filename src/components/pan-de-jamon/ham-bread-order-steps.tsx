import { BadgeCheck, Banknote, Bike, ChefHat, ClipboardCheck, PackageCheck, ShoppingBag, XCircle, type LucideIcon } from "lucide-react";
import type { HamBreadStepKey, HamBreadTimeline } from "@/lib/pan-de-jamon-api";
import "./ham-bread-order-steps.css";

const ICONS: Record<HamBreadStepKey, LucideIcon> = {
  received: ClipboardCheck,
  payment_reported: Banknote,
  payment_verified: BadgeCheck,
  preparing: ChefHat,
  ready_for_pickup: ShoppingBag,
  out_for_delivery: Bike,
  picked_up: PackageCheck,
  delivered: PackageCheck,
};

const STATE = { done: "hecho", current: "en curso", pending: "pendiente" } as const;

const when = new Intl.DateTimeFormat("es-VE", {
  timeZone: "America/Caracas",
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

/**
 * Recorrido del pedido, como en una empresa de envíos (la-bodega-api spec 198).
 * Los nombres y las horas vienen del servidor: aquí, en Mi Club y en el panel
 * se lee lo mismo.
 */
export function HamBreadOrderSteps({ timeline }: { timeline: HamBreadTimeline }) {
  const { steps, closing } = timeline;
  return (
    <div className="order-steps">
      <ol className="order-steps__list" aria-label="Pasos de tu pedido">
        {steps.map((step, index) => {
          const Icon = ICONS[step.key];
          const next = steps[index + 1];
          return (
            <li
              key={step.key}
              className="order-steps__step"
              data-state={step.state}
              data-next={next && next.state !== "pending" ? "reached" : undefined}
              aria-current={step.state === "current" ? "step" : undefined}
            >
              <span className="order-steps__icon">
                <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
              </span>
              <span className="order-steps__text">
                <span>
                  {step.label}
                  <span className="sr-only">, {STATE[step.state]}</span>
                </span>
                {step.at && <time dateTime={step.at}>{when.format(new Date(step.at))}</time>}
              </span>
            </li>
          );
        })}
      </ol>
      {closing && (
        <p className="order-steps__closing">
          <XCircle size={19} aria-hidden="true" />
          <span>
            {closing.label}
            {closing.at && <time dateTime={closing.at}>{when.format(new Date(closing.at))}</time>}
          </span>
        </p>
      )}
    </div>
  );
}
