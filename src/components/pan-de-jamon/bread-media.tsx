"use client";

import { useState } from "react";
import Image from "next/image";
import { Photo } from "@/components/landing/photo";
import type { DialogTarget } from "@/components/pedidos/product-dialog";
import { breadImageUrl } from "./bread-images";

/** Cabecera del diálogo: la imagen del pan; la foto del producto, si existe, a un toque. */
export function BreadDialogMedia({ target }: { target: DialogTarget }) {
  const [photo, setPhoto] = useState(false);
  if (photo && target.image) {
    return (
      <>
        <Photo id={target.image} alt={target.name} w={900} h={560} sizes="(max-width: 640px) 100vw, 448px" />
        <MediaToggle label="Ver ilustración" onClick={() => setPhoto(false)} />
      </>
    );
  }
  return (
    <>
      <span aria-hidden="true" className="navidad-thumb absolute inset-0" />
      <Image
        src={breadImageUrl(target.name)}
        alt={target.name}
        width={900}
        height={900}
        sizes="(max-width: 640px) 100vw, 448px"
        className="navidad-dialog-bread absolute inset-0 size-full object-contain p-2"
      />
      {target.image && <MediaToggle label="Ver foto" onClick={() => setPhoto(true)} />}
    </>
  );
}

/** Miniatura del carrito: la ilustración del pan sobre el fondo navideño. */
export function BreadThumb({ name }: { name: string }) {
  return (
    <>
      <span aria-hidden="true" className="navidad-thumb absolute inset-0" />
      <Image src={breadImageUrl(name)} alt={name} width={200} height={200} sizes="76px" className="absolute inset-0 size-full object-contain p-1" />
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
