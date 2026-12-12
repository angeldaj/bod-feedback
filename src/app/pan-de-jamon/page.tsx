import type { Metadata } from "next";
import { PanDeJamonExperience } from "@/components/pan-de-jamon/pan-de-jamon-experience";
import { SeasonFonts } from "./season-fonts";

export const metadata: Metadata = {
  title: "Pide tu pan de jamón",
  description:
    "Pan de jamón de La Bodega: elige el día, delivery o retiro en local, y paga con pago móvil.",
};

export default function PanDeJamonPage() {
  return (
    <>
      <SeasonFonts />
      <PanDeJamonExperience />
    </>
  );
}
