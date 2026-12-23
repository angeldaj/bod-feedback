import type { Metadata } from "next";
import { BodegaOnlineExperience } from "@/components/bodega-online/bodega-online-experience";

export const metadata: Metadata = {
  title: "Bodega Online · Todo lo bueno de La Bodega",
  description:
    "Tu entrada al mundo de La Bodega. Pide tu pan de jamón, únete a Bodega Club, cuéntanos cómo te fue y síguenos en redes sociales.",
  alternates: { canonical: "/bodega-online" },
  openGraph: {
    title: "Bodega Online · Pan de jamón, Club y redes en un solo lugar",
    description:
      "Pide tu pan de jamón, entra a Bodega Club, atención y redes. Siempre hay algo bueno por descubrir.",
    url: "/bodega-online",
    locale: "es_VE",
    type: "website",
  },
};

export default function BodegaOnlinePage() {
  return <BodegaOnlineExperience />;
}
