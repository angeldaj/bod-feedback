import type { Metadata } from "next";
import { BodegaOnlinePoster } from "@/components/bodega-online/poster";

export const metadata: Metadata = {
  title: "Bodega Online · QR para imprimir",
  robots: { index: false, follow: false },
};

export default function BodegaOnlineQrPage() {
  return <BodegaOnlinePoster />;
}
