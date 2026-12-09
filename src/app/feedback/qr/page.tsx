import type { Metadata } from "next";
import { QuejaQrPoster } from "@/components/feedback/queja-qr-poster";

export const metadata: Metadata = {
  title: "QR Quejas",
  description: "Flyer imprimible con el QR para reportar una queja en La Bodega.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <QuejaQrPoster />;
}
