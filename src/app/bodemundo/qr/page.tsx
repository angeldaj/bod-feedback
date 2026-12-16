import type { Metadata } from "next";
import { BodemundoPoster } from "@/components/bodemundo/poster";

export const metadata: Metadata = {
  title: "Bodemundo · QR para imprimir",
  robots: { index: false, follow: false },
};

export default function BodemundoQrPage() {
  return <BodemundoPoster />;
}
