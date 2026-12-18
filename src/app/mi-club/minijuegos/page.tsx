import type { Metadata } from "next";
import { EssentialGames as MinijuegosScreen } from "@/components/mi-club/essential";

export const metadata: Metadata = {
  title: "Minijuegos | Mi Club",
  description:
    "Raspadito de Navidad, Ruleta, Palabra del día y Bodingo: los juegos de Bodega Club para sumar puntos y premios.",
};

export default function Page() {
  return <MinijuegosScreen />;
}
