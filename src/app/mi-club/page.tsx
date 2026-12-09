import type { Metadata } from "next";
import { EssentialHome as HomeScreen } from "@/components/mi-club/essential";

export const metadata: Metadata = {
  title: "Mi Club | Pan de jamón y Raspadito de Navidad",
  description:
    "El pan de jamón de La Bodega ya está listo para tu mesa. Activa tu raspadito y consulta tu tarjeta, puntos y premios.",
};

export default function MiClubHomePage() {
  return <HomeScreen />;
}
