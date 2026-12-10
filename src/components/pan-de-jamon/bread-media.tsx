"use client";

import { useState } from "react";
import { Photo } from "@/components/landing/photo";
import type { Product } from "@/lib/pedidos-api";
import type { DialogTarget } from "@/components/pedidos/product-dialog";
import { BreadCanvas, useStageStatus } from "./scene/christmas-stage";

/** Miniatura de la tarjeta: el pan 3D girando, o la foto si no hay 3D. */
export function BreadThumb({ product, index }: { product: Product; index: number }) {
  const status = useStageStatus();
  if (status === "off") return <Photo id={product.image} alt={product.name} w={320} h={320} sizes="108px" />;
  return (
    <>
      <span aria-hidden="true" className="navidad-thumb absolute inset-0" />
      {status !== "loading" && (
        <BreadCanvas name={product.name} phase={index * 1.3} className="absolute inset-0 size-full" />
      )}
    </>
  );
}

/** Cabecera del diálogo: el pan 3D para girarlo con el dedo; la foto, si existe, a un toque. */
export function BreadDialogMedia({ target }: { target: DialogTarget }) {
  const status = useStageStatus();
  const [photo, setPhoto] = useState(false);
  if (status === "off" || (photo && target.image)) {
    return (
      <>
        <Photo id={target.image} alt={target.name} w={900} h={560} sizes="(max-width: 640px) 100vw, 448px" />
        {status !== "off" && <MediaToggle label="Ver en 3D" onClick={() => setPhoto(false)} />}
      </>
    );
  }
  return (
    <>
      <span aria-hidden="true" className="navidad-thumb absolute inset-0" />
      {status !== "loading" && <BreadCanvas name={target.name} draggable className="absolute inset-0 size-full" />}
      <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-[rgba(13,36,28,0.7)] px-3 py-1 text-[12px] uppercase tracking-[0.16em] text-body backdrop-blur-sm">
        Desliza para girarlo
      </span>
      {target.image && <MediaToggle label="Ver foto" onClick={() => setPhoto(true)} />}
    </>
  );
}

function MediaToggle({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="absolute top-3 left-3 z-[1] rounded-full bg-[rgba(13,36,28,0.78)] px-4 py-2 text-[13px] font-semibold uppercase tracking-[0.12em] text-cream backdrop-blur-md transition-colors hover:text-gold"
    >
      {label}
    </button>
  );
}
