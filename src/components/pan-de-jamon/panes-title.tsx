/**
 * El título de la sección de panes: una guirnalda de pino que cuelga en
 * curva sobre «Nuestros panes de jamón», en letra de rótulo blanca.
 */
export function PanesTitle() {
  return (
    <div className="navidad-garland">
      {/* eslint-disable-next-line @next/next/no-img-element -- capa decorativa ya optimizada (webp) */}
      <img src="/pan-de-jamon/titulo/guirnalda.webp" alt="" aria-hidden="true" className="navidad-garland__img" />
      <h2 id="navidad-panes" className="navidad-garland__title m-0 text-balance text-center text-[40px] md:text-[60px]">
        Nuestros panes de jamón
      </h2>
    </div>
  );
}
