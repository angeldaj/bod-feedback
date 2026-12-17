import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Globe2, MessageCircle, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/satisfaccion/brand-logo";
import { BodegaOnlineSocials } from "@/components/bodega-online/socials";
import styles from "@/components/bodega-online/bodega-online.module.css";

export const metadata: Metadata = {
  title: "Bodega Online · Todo lo bueno de La Bodega",
  description: "Tu entrada al mundo de La Bodega. Únete a Bodega Club, cuéntanos cómo te fue y síguenos en nuestras redes sociales.",
  alternates: { canonical: "/bodega-online" },
  openGraph: {
    title: "Bodega Online · Todo lo bueno, en un solo lugar",
    description: "Bodega Club, atención y redes. Siempre hay algo bueno por descubrir.",
    url: "/bodega-online",
    locale: "es_VE",
    type: "website",
  },
};

export default function BodegaOnlinePage() {
  return (
    <main className={styles.world}>
      <div className={styles.container}>
        <header className={styles.header}>
          <Link href="/" aria-label="La Bodega, inicio" className={styles.logo}><BrandLogo width={65} /></Link>
          <span>Puerto Ordaz, Venezuela <span className={styles.liveDot} aria-hidden="true" /></span>
        </header>

        <div className={styles.layout}>
          <section className={styles.hero} aria-labelledby="bodega-online-title">
            <p className={styles.eyebrow}><span /> Bienvenido a tu Bodega Online</p>
            <h1 id="bodega-online-title" aria-label="Bodega Online" className={styles.title}><span>BODEGA</span><span>ONLINE<span className={styles.titleDot}>.</span></span></h1>
            <p className={styles.intro}>Lo bueno de La Bodega.<br /><em>Mucho más cerca de ti.</em></p>
            <div className={styles.worldArt} aria-hidden="true">
              <div className={styles.orbit}><Globe2 strokeWidth={0.65} /><span className={styles.orbitStar}>✳</span></div>
              <span className={styles.artCaption}>Buen pan. Buena mesa. Buena compañía.</span>
              <span className={styles.sticker}>Hecho para<br /><em>compartir.</em></span>
            </div>
            <a href="#descubre" className={styles.discover}>Elige tu próximo plan <ArrowDown size={16} /></a>
          </section>

          <section id="descubre" className={styles.destinations} aria-label="Explora La Bodega">
            <div className={styles.sectionLabel}><span>Tu Bodega, a un toque</span><span>01 — 05</span></div>
            <Link href="/bodega-club" className={styles.club}>
              <div className={styles.cardTop}><span className={styles.pill}><Sparkles size={14} /> Aquí ser de la casa tiene premio</span><ArrowUpRight className={styles.cardArrow} aria-hidden="true" /></div>
              <span className={styles.clubTitle}>Bodega<br /><em>Club.</em></span>
              <div className={styles.clubBottom}><p>Suma puntos. Descubre premios.<br />Haz de cada visita algo más.</p><span className={styles.roundArrow}><ArrowUpRight aria-hidden="true" /></span></div>
              <span className={styles.clubSeal} aria-hidden="true">B<span>DE LA CASA</span></span>
            </Link>
            <Link href="/feedback?tab=urgente" className={styles.feedback}>
              <span className={styles.feedbackIcon}><MessageCircle size={25} strokeWidth={1.5} aria-hidden="true" /></span>
              <span><span className={styles.smallLabel}>Queremos escucharte</span><strong>¿Algo no salió bien?</strong><span className={styles.feedbackDescription}>Déjanos tu queja. Estamos para atenderte.</span></span>
              <ArrowUpRight className={styles.feedbackArrow} aria-hidden="true" />
            </Link>
            <div className={styles.socialHeading}><span>Sigue lo que se está cocinando</span><span aria-hidden="true">↘</span></div>
            <BodegaOnlineSocials />
          </section>
        </div>

        <footer className={styles.footer}><span>La Bodega <span aria-hidden="true">✳</span> Siempre hay algo bueno.</span><Link href="/">Restaurante · Panadería <ArrowUpRight size={14} /></Link></footer>
      </div>
    </main>
  );
}
