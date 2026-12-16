import { ArrowUpRight, Music2 } from "lucide-react";
import styles from "./bodega-online.module.css";

function Instagram() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".9" fill="currentColor" stroke="none" /></svg>;
}

function Facebook() {
  return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 21v-8h3l.6-4H14V7c0-1.2.6-2 2-2h2V1.5L15 1c-3.1 0-5 2-5 5v3H7v4h3v8" /></svg>;
}

// Keep official profile URLs together; no tracking or third-party link service.
const networks = [
  { name: "Instagram", detail: "Un poquito de antojo en tu feed.", href: "https://www.instagram.com/panaderialabodega/", Icon: Instagram },
  { name: "Facebook", detail: "Las novedades de la casa.", href: "https://www.facebook.com/p/Panaderia-la-bodega-II-61569836213613/?locale=es_LA", Icon: Facebook },
  { name: "TikTok", detail: "El lado más espontáneo de La Bodega.", href: "https://www.tiktok.com/@panaderialabodega", Icon: Music2 },
];

export function BodegaOnlineSocials() {
  return <div className={styles.socials}>{networks.map(({ name, detail, href, Icon }) => (
    <a key={name} href={href} target="_blank" rel="noopener noreferrer" className={styles.social} aria-label={`${name} de La Bodega (abre en una pestaña nueva)`}>
      <Icon size={24} strokeWidth={1.5} aria-hidden="true" /><span><strong>{name}</strong><span>{detail}</span></span><ArrowUpRight size={21} aria-hidden="true" />
    </a>
  ))}</div>;
}
