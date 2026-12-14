"use client";

import { useState } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { claimHamBreadOrder } from "@/lib/pan-de-jamon-api";
import { useMember } from "@/lib/member-session";
import { cls } from "@/components/pedidos/shared";
import { ClubAuthSheet, type ClubPrefill } from "./club-auth-sheet";

const EMPTY_PREFILL: ClubPrefill = {
  name: "",
  nationality: "V",
  cedula: "",
  phone: "",
};

/**
 * Invitación al invitado (la-bodega-api spec 194, RF-20/RF-21): entra o se
 * registra en Bodega Club y el pedido de este enlace pasa a su cuenta, con su
 * pase en la Wallet si es retiro pagado.
 */
export function SaveToClub({
  token,
  mode,
  prefill = EMPTY_PREFILL,
  onSaved,
}: {
  token: string;
  mode: "pickup" | "delivery";
  prefill?: ClubPrefill;
  onSaved?: () => void;
}) {
  const { member, authedRequest } = useMember();
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const claim = async () => {
    setBusy(true);
    setError(null);
    try {
      await authedRequest((accessToken) =>
        claimHamBreadOrder(token, accessToken),
      );
      setSaved(true);
      onSaved?.();
    } catch (e) {
      const status =
        e instanceof Error && "status" in e
          ? (e as { status?: number }).status
          : undefined;
      setError(
        status === 409
          ? "Este pedido ya está guardado en otra cuenta de Bodega Club."
          : "No pudimos guardar tu pedido. Intenta de nuevo en un momento.",
      );
    } finally {
      setBusy(false);
    }
  };

  if (saved) {
    return (
      <div
        className={`${cls.panel} flex w-full flex-col items-center gap-3 p-5 text-center`}
      >
        <p className="m-0 text-[16px] leading-snug text-body">
          ¡Listo! Tu pedido quedó guardado en Bodega Club.
        </p>
        <Link
          href={mode === "pickup" ? "/mi-club/wallet" : "/mi-club/pedidos"}
          className="font-semibold text-gold underline underline-offset-4"
        >
          {mode === "pickup" ? "Ver en mi Wallet" : "Ver mis pedidos"}
        </Link>
      </div>
    );
  }

  return (
    <div
      className={`${cls.panel} flex w-full flex-col items-center gap-3 p-5 text-center`}
    >
      <span className="text-gold">
        <Sparkles size={24} aria-hidden="true" />
      </span>
      <p className="m-0 text-[18px] font-semibold text-cream">
        Guarda tu pase en Bodega Club
      </p>
      <p className="m-0 max-w-[36ch] text-[15px] leading-snug text-body">
        {mode === "pickup"
          ? "Tu QR de retiro te queda en la Wallet y sigues tu pedido desde el Club."
          : "Sigue el estado de tu pedido desde el Club."}
      </p>
      {error && (
        <p role="alert" className={cls.error}>
          {error}
        </p>
      )}
      <Button
        variant="popGhost"
        size="popLg"
        className="w-full"
        disabled={busy}
        onClick={() => (member ? void claim() : setOpen(true))}
      >
        {busy
          ? "Guardando…"
          : member
            ? `Guardar en la cuenta de ${member.firstName}`
            : "Entrar o crear mi cuenta"}
      </Button>
      <ClubAuthSheet
        open={open}
        onClose={() => setOpen(false)}
        prefill={prefill}
        title="Guarda tu pase en Bodega Club"
        description="Entra o crea tu cuenta y este pedido queda guardado en ella."
        onAuthenticated={() => {
          setOpen(false);
          void claim();
        }}
      />
    </div>
  );
}
