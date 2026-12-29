import type { Metadata } from "next";
import { BodegaOnlineExperience } from "@/components/bodega-online/bodega-online-experience";

export const metadata: Metadata = {
  title: "Bodega Online · Todo lo bueno de La Bodega",
  description:
    "Tu entrada al mundo de La Bodega. Venta online de pan de jamón, Bodega Club, módulo de quejas y redes sociales.",
  alternates: { canonical: "/bodega-online" },
  openGraph: {
    title: "Bodega Online · Venta online, Club y quejas en un solo lugar",
    description:
      "Pedidos online de pan de jamón, Bodega Club, quejas y redes. Siempre hay algo bueno por descubrir.",
    url: "/bodega-online",
    locale: "es_VE",
    type: "website",
  },
};

export default function BodegaOnlinePage() {
  return <BodegaOnlineExperience />;
}
