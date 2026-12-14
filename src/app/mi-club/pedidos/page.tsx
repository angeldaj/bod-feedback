import type { Metadata } from "next";
import { PedidosScreen } from "@/components/mi-club/screens/pedidos-screen";

export const metadata: Metadata = {
  title: "Pedidos | Mi Club",
  description: "Sigue tus pedidos de pan de jamón con Bodega Club: el estado de tu pago y de la entrega.",
};

export default function Page() {
  return <PedidosScreen />;
}
