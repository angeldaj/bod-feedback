import type { Metadata } from "next";
import { EssentialHome as HomeScreen } from "@/components/mi-club/essential";

export const metadata: Metadata = {
  title: "Mi Club | Año Nuevo 2027 y Ticket Navideño",
  description:
    "Recibe el 2027 con tu ticket navideño de La Bodega. Activa tus raspaditos antes del 6 de enero, consulta tus puntos y revisa tus premios.",
};

export default function MiClubHomePage() {
  return <HomeScreen />;
}
