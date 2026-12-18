"use client";

import { Gift, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Member } from "@/lib/loyalty-api";
import { cls } from "@/components/pedidos/shared";

/**
 * «Tus datos» del pan de jamón (la-bodega-api spec 194, RF-1): elegir entre
 * Bodega Club y seguir sin cuenta, o ver con qué socio se está comprando.
 */
export function ClubChoice({
  member,
  loading,
  guest,
  onClub,
  onGuest,
  onSignOut,
}: {
  member: Member | null;
  /** Se está recuperando la sesión guardada. */
  loading: boolean;
  /** Eligió seguir sin cuenta. */
  guest: boolean;
  onClub: () => void;
  onGuest: () => void;
  onSignOut: () => void;
}) {
  if (loading) return null;

  if (member) {
    return (
      <div
        className={`${cls.panel} flex flex-wrap items-center gap-3 px-5 py-4`}
      >
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-[rgba(217,169,74,0.16)] text-gold">
          <UserRound size={20} aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-[16px] font-semibold text-cream">
            Comprando como {member.firstName}
          </span>
          <span className="text-[14px] text-label">
            Bodega Club · tu pase de retiro irá a tu Wallet
          </span>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="text-[15px] font-semibold text-gold underline underline-offset-4"
        >
          No soy yo
        </button>
      </div>
    );
  }

  if (guest) {
    return (
      <p className="m-0 text-[15px] text-label">
        ¿Eres socio de Bodega Club?{" "}
        <button
          type="button"
          onClick={onClub}
          className="font-semibold text-gold underline underline-offset-4"
        >
          Inicia sesión
        </button>
      </p>
    );
  }

  return (
    <div className={`${cls.panel} flex flex-col gap-4 p-5`}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 text-gold">
          <Gift size={22} aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <span className="text-[18px] font-semibold text-cream">
            ¿Cómo quieres seguir?
          </span>
          <span className="text-[15px] leading-snug text-body">
            Con Bodega Club ganas{" "}
            <strong className="font-semibold text-gold">
              premios y otras sorpresas
            </strong>
            . Además, tus datos se llenan solos y sigues tu pedido desde el
            Club.
          </span>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Button variant="pop" size="popLg" className="w-full" onClick={onClub}>
          Continuar con Bodega Club
        </Button>
        <Button
          variant="popGhost"
          size="popLg"
          className="w-full"
          onClick={onGuest}
        >
          Seguir sin cuenta
        </Button>
      </div>
    </div>
  );
}
