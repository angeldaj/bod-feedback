"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Download, Printer } from "lucide-react";
import { BrandLogo } from "@/components/satisfaccion/brand-logo";
import { BODEGA_ONLINE_URL, BodegaOnlineQR } from "./qr";
import styles from "./bodega-online.module.css";

export function BodegaOnlinePoster() {
  const qr = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  async function download() {
    setError("");
    setDownloading(true);
    try {
      const source = qr.current?.querySelector("svg");
      if (!source) throw new Error("QR no disponible");
      const response = await fetch("/logo-bodega.png");
      if (!response.ok) throw new Error("Logo no disponible");
      const blob = await response.blob();
      const logo = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
      const svg = source.cloneNode(true) as SVGSVGElement;
      svg.querySelector("image")?.setAttribute("href", logo);
      const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = "bodega-online-qr.svg";
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError("No pudimos descargar el QR. Intenta de nuevo o imprime el cartel.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <main className={styles.printPage}>
      <div className={`${styles.printTools} lb-no-print`}>
        <Link href="/bodega-online"><ArrowLeft size={17} /> Volver a Bodega Online</Link>
        <h1>Un código. Tu Bodega Online.</h1>
        <p>Pegatina de mesa · 120 × 60 mm · Un solo QR con el logo de La Bodega.</p>
      </div>
      <div className={styles.posterViewport}>
        <section className={`${styles.poster} lb-qr-poster`} aria-label="Cartel imprimible de Bodega Online">
          <header className={styles.posterHeader}><BrandLogo width={62} /><span>Tu conexión con La Bodega <ArrowUpRight size={18} /></span></header>
          <div className={styles.posterBody}>
            <div ref={qr} className={styles.posterQr}><BodegaOnlineQR /><span>ESCANEA Y DESCUBRE ↗</span></div>
            <div className={styles.posterCopy}><span>Bienvenido a</span><h2>BODEGA ONLINE<span>.</span></h2><p>Todo lo bueno.<br /><em>En un solo lugar.</em></p></div>
          </div>
          <footer className={styles.posterFooter}><span>Club · Atención · Redes sociales</span><span>labodega-ve.com/bodega-online</span></footer>
        </section>
      </div>
      <div className={`${styles.printActions} lb-no-print`}>
        <button type="button" onClick={() => window.print()}><Printer size={18} /> Imprimir cartel / PDF</button>
        <button type="button" onClick={download} disabled={downloading}><Download size={18} /> {downloading ? "Preparando…" : "Descargar QR en SVG"}</button>
        <p>Imprime al 100 % de escala, con los gráficos de fondo activados.<br />El SVG incluye el logo y puede ampliarse sin perder calidad.</p>
        <p role="status">{error}</p>
        <a href={BODEGA_ONLINE_URL}>Abrir destino del QR <ArrowUpRight size={15} /></a>
      </div>
    </main>
  );
}
