"use client";

import { HeroCanvas, useStageStatus } from "./scene/christmas-stage";

/** Árbol plano en SVG: lo que se ve si el navegador no tiene 3D. */
function TreeArt() {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" className="absolute inset-x-0 bottom-6 mx-auto h-[78%] w-auto">
      <ellipse cx="100" cy="186" rx="86" ry="10" fill="#f4ecdf" />
      <rect x="93" y="160" width="14" height="22" fill="#7a4a2a" />
      <path d="M100 96 150 166H50Z" fill="#4f9b62" />
      <path d="M100 70 138 128H62Z" fill="#5aa86d" />
      <path d="M100 44 126 94H74Z" fill="#4f9b62" />
      <path d="m100 22 5 11h12l-10 7 4 12-11-7-11 7 4-12-10-7h12z" fill="#e2b25e" />
      {[
        [80, 150, "#c8553d"],
        [118, 140, "#e2b25e"],
        [92, 116, "#f3e6d0"],
        [110, 84, "#c8553d"],
        [88, 78, "#e2b25e"],
      ].map(([cx, cy, fill]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="5" fill={fill as string} />
      ))}
    </svg>
  );
}

/**
 * Encabezado del menú navideño: título y, debajo, el árbol 3D con los panes
 * del catálogo cayendo al pie como regalos.
 */
export function ChristmasHero({ productNames }: { productNames: string[] | null }) {
  const status = useStageStatus();
  return (
    <section aria-label="Menú navideño" className="navidad-hero relative mt-4 overflow-hidden rounded-[28px] md:mt-6">
      <div className="relative z-[1] flex flex-col items-center gap-2 px-5 pt-7 text-center md:pt-9">
        <span className="navidad-eyebrow">Menú navideño</span>
        <h1 className="m-0 font-serif text-[44px] font-semibold leading-[0.95] text-cream md:text-[60px]">Pan de jamón</h1>
        <p className="max-w-[42ch] text-[16px] leading-snug text-body">
          Horneado en casa para tu mesa de diciembre. Elige el día y recíbelo en tu casa o retíralo en tu local.
        </p>
        <span aria-hidden="true" className="navidad-divider mt-1" />
      </div>
      <div className="relative -mt-2 aspect-square md:mt-2 w-full sm:aspect-[4/3] md:aspect-auto md:h-[480px]">
        {status === "off" ? (
          <TreeArt />
        ) : (
          productNames && <HeroCanvas productNames={productNames} className="absolute inset-0 size-full" />
        )}
      </div>
    </section>
  );
}
