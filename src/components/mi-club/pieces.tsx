"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ImageIcon } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Voucher } from "@/lib/club-api";
import { useClub } from "./club-provider";
import { ORIGIN_SHORT, expiryLabel, voucherIcon, voucherKindClass, type Tone } from "./club-visuals";

function normalizeImageSrc(value?: string | null): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:")
  ) {
    return trimmed;
  }
  return `/${trimmed}`;
}

/**
 * Espacio para foto con respaldo automático. Muestra el fondo cálido mientras
 * carga la imagen, cae a `fallbackSrc` si `src` falla (404, red lenta, URL
 * rota o fallo previo a la hidratación) y finalmente al placeholder ilustrado.
 */
export function ImageSlot({
  tone,
  icon: Icon,
  caption,
  src,
  fallbackSrc,
  eager = false,
  priority = false,
}: {
  tone: Tone;
  icon: LucideIcon;
  caption?: string;
  src?: string | null;
  fallbackSrc?: string | null;
  eager?: boolean;
  priority?: boolean;
}) {
  const candidates = useMemo(() => {
    const primary = normalizeImageSrc(src);
    const secondary = normalizeImageSrc(fallbackSrc);
    const list: string[] = [];
    if (primary) list.push(primary);
    if (secondary && secondary !== primary) list.push(secondary);
    return list;
  }, [src, fallbackSrc]);

  const candidatesKey = candidates.join("|");
  const [failedState, setFailedState] = useState<{ key: string; index: number }>({
    key: candidatesKey,
    index: 0,
  });
  const imgRef = useRef<HTMLImageElement>(null);

  const index = failedState.key === candidatesKey ? failedState.index : 0;
  const activeSrc = candidates[index] ?? null;

  useEffect(() => {
    const img = imgRef.current;
    if (!img || !activeSrc) return;
    if (img.complete && img.naturalWidth === 0) {
      setFailedState({ key: candidatesKey, index: index + 1 });
    }
  }, [activeSrc, candidatesKey, index]);

  if (activeSrc) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- origen arbitrario del backend con respaldo local
      <img
        ref={imgRef}
        key={activeSrc}
        className="ph-photo"
        src={activeSrc}
        alt={caption ?? ""}
        loading={eager ? "eager" : "lazy"}
        decoding="sync"
        fetchPriority={priority ? "high" : undefined}
        onError={() => setFailedState({ key: candidatesKey, index: index + 1 })}
      />
    );
  }

  return (
    <div
      className={`ph-img tone-${tone}`}
      role="img"
      aria-label={caption ? `Espacio para foto: ${caption}` : "Espacio para foto"}
    >
      <span className="ph-glyph">
        <Icon aria-hidden="true" strokeWidth={1.6} />
      </span>
      {caption ? (
        <span className="ph-cap">
          <ImageIcon aria-hidden="true" />
          Foto: {caption}
        </span>
      ) : null}
    </div>
  );
}

/** Bolsillo de la Bodega Wallet: los vouchers asoman por encima. */
export function WalletPocket({ vouchers, compact = false }: { vouchers: Voucher[]; compact?: boolean }) {
  const { openOverlay } = useClub();
  const shown = vouchers.slice(0, compact ? 3 : 4);
  const more = vouchers.length - shown.length;
  const soonest = vouchers[0];

  return (
    <div className={`pocket-wrap${compact ? " compact" : ""}`} style={{ "--n": shown.length } as React.CSSProperties}>
      {shown.map((v, i) => {
        const Icon = voucherIcon(v);
        const expiry = expiryLabel(v.expiresAt);
        return (
          <button
            key={v.id}
            type="button"
            className={`vch ${voucherKindClass(v)}`}
            style={{ "--i": i } as React.CSSProperties}
            onClick={() => openOverlay({ type: "voucher", id: v.id })}
            aria-label={`${v.title}, ${ORIGIN_SHORT(v).toLowerCase()}, ${expiry}`}
          >
            <span className="vch-l">
              <span className="ic">
                <Icon aria-hidden="true" />
              </span>
              <span>
                <b>{v.title}</b>
                <small>
                  {ORIGIN_SHORT(v)}, {expiry.toLowerCase()}
                </small>
              </span>
            </span>
            <span className="vch-r">{v.valueLabel}</span>
          </button>
        );
      })}
      <div className="pocket">
        <span className="pocket-stitch" aria-hidden="true" />
        {vouchers.length ? (
          <div className="pocket-c">
            <span className="big">{vouchers.length}</span>
            <b>{vouchers.length === 1 ? "Voucher activo" : "Vouchers activos"}</b>
            <small>
              {more > 0 ? `y ${more} más adentro. ` : ""}El próximo: {expiryLabel(soonest.expiresAt).toLowerCase()}
            </small>
          </div>
        ) : (
          <p className="pocket-empty">Tu Wallet está vacía. Canjea puntos o espera un regalo de la casa.</p>
        )}
      </div>
    </div>
  );
}

export function Skeleton({ height, className = "" }: { height: number | string; className?: string }) {
  return <div className={`sk ${className}`} style={{ height }} aria-hidden="true" />;
}
