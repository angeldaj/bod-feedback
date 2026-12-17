import QRCode from "react-qr-code";

export const BODEGA_ONLINE_URL = "https://labodega-ve.com/bodega-online";

/** Four-plus quiet modules, H correction and a small, self-contained logo badge. */
export function BodegaOnlineQR({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 304 304" width="304" height="304" role="img" aria-label="Escanea para abrir Bodega Online" className={className}>
      <title>{`La Bodega · ${BODEGA_ONLINE_URL}`}</title>
      <rect width="304" height="304" fill="#ffffff" />
      <g transform="translate(24 24)"><QRCode value={BODEGA_ONLINE_URL} size={256} level="H" bgColor="#ffffff" fgColor="#171510" /></g>
      <rect x="122" y="122" width="60" height="60" rx="3" fill="#ffffff" />
      <rect x="126" y="126" width="52" height="52" rx="2" fill="#171510" />
      <image href="/logo-bodega.png" x="129" y="129" width="46" height="46" />
    </svg>
  );
}
