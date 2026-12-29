import type { Metadata } from "next";
import { HamBreadOrderTracking } from "@/components/pan-de-jamon/ham-bread-order-tracking";
import { SeasonFonts } from "../../season-fonts";

// El enlace es privado (lleva el QR de retiro): no se indexa.
export const metadata: Metadata = {
  title: "Tu pan de jamón",
  robots: { index: false, follow: false },
};

export default async function HamBreadOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ delivery?: string | string[] }>;
}) {
  const { token } = await params;
  const { delivery } = await searchParams;
  return (
    <>
      <SeasonFonts />
      <HamBreadOrderTracking token={token} startDelivery={delivery === "1"} />
    </>
  );
}
