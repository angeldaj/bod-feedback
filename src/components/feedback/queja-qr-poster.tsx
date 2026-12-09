"use client";

import { SurveyQR } from "@/components/satisfaccion/survey-qr";
import { BrandLogo } from "@/components/satisfaccion/brand-logo";
import { Button } from "@/components/ui/button";

// Abre directo el reporte de queja; `utm_source` separa los escaneos del flyer.
const QUEJA_URL =
  "https://labodega-ve.com/feedback?tab=urgente&utm_source=flyer-quejas&utm_medium=qr";
const PRETTY_URL = "labodega-ve.com/feedback";

// Esfera de reloj: 60 marcas y el primer cuarto (los 15 minutos) encendido en coral.
const R = 88;
const QUARTER = (2 * Math.PI * R) / 4;

function Dial() {
  return (
    <div className="relative size-[50mm] rounded-full bg-[radial-gradient(closest-side,rgba(11,9,6,0.7),rgba(11,9,6,0.45)_80%,transparent)]">
      <svg viewBox="0 0 200 200" className="absolute inset-0 size-full" aria-hidden="true">
        {Array.from({ length: 60 }, (_, i) => {
          const major = i % 5 === 0;
          const lit = i <= 15;
          return (
            <line
              key={i}
              x1="100"
              y1={major ? 3 : 5}
              x2="100"
              y2={major ? 13 : 10}
              transform={`rotate(${i * 6} 100 100)`}
              stroke={lit ? "var(--lb-coral)" : "var(--lb-hair-ghost)"}
              strokeWidth={major ? 2.2 : 1}
            />
          );
        })}
        <circle cx="100" cy="100" r={R} fill="none" stroke="var(--lb-hair-div)" strokeWidth="1" />
        <circle
          cx="100"
          cy="100"
          r={R}
          fill="none"
          stroke="var(--lb-coral)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={`${QUARTER} ${QUARTER * 4}`}
          transform="rotate(-90 100 100)"
        />
        {/* Aguja detenida en el minuto 15 */}
        <circle cx={100 + R} cy="100" r="6" fill="var(--lb-coral)" />
        <circle cx={100 + R} cy="100" r="2.4" fill="var(--lb-ink-on-gold)" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[11px] font-semibold uppercase tracking-[0.42em] pl-[0.42em] text-muted-ink">
          Máximo
        </span>
        <span className="text-[100px] font-semibold leading-[0.82] tracking-[-0.04em] text-cream">
          15
        </span>
        <span className="mt-1 text-[13px] font-semibold uppercase tracking-[0.42em] pl-[0.42em] text-coral">
          minutos
        </span>
      </div>
    </div>
  );
}

function Flyer() {
  return (
    // A5 (148 × 210 mm): sale exacto al imprimir o guardar como PDF.
    <section className="lb-qr-poster relative flex h-[210mm] w-[148mm] shrink-0 flex-col overflow-hidden border border-hair-card bg-[color:var(--lb-grad-2)] px-[10mm] pb-[7mm] pt-[8mm] text-cream">
      {/* Foto a sangre: la clienta levanta la mano y la atienden — el mensaje del flyer. */}
      {/* Foto con velos y fundido ya horneados en el JPG: las máscaras CSS no
          sobreviven a todos los visores de PDF. */}
      {/* eslint-disable-next-line @next/next/no-img-element -- asset local, sin loader */}
      <img
        src="/img/flyer-queja-bg.jpg"
        alt=""
        className="pointer-events-none absolute inset-x-0 top-0 h-[78%] w-full"
      />
      {/* Brasa coral donde la foto se funde con el fondo */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-[-20mm] top-[58%] h-[90mm] w-[150mm] -translate-y-1/2"
        style={{
          background:
            "radial-gradient(closest-side, rgba(255,106,61,0.30), rgba(226,73,42,0.10) 55%, transparent 75%)",
        }}
      />
      <header className="relative flex items-center justify-between">
        <BrandLogo width={60} />
        <span className="border border-coral bg-[rgba(11,9,6,0.55)] px-[3mm] py-[1.4mm] text-[10px] font-semibold uppercase tracking-[0.3em] text-coral">
          Garantía La Bodega
        </span>
      </header>

      <div className="relative mt-[4mm]">
        <Dial />
      </div>

      <div className="relative mt-auto">
        <span aria-hidden="true" className="block h-[3px] w-[16mm] bg-coral" />
        <h1 className="m-0 mt-[3mm] text-[44px] font-semibold uppercase leading-[0.9] tracking-[0.005em] [text-shadow:0_2px_18px_rgba(0,0,0,0.6)]">
          ¿Algo no salió
          <br />
          <span className="text-coral">como esperabas?</span>
        </h1>
        <p className="m-0 mt-[3mm] text-[16px] font-medium leading-[1.3] text-cream">
          Escanea y cuéntanos. Te atendemos en 15 minutos o menos.{" "}
          <span className="font-semibold uppercase tracking-[0.12em] text-coral">
            Garantizado.
          </span>
        </p>
      </div>

      <div className="relative mt-[5mm] flex items-center gap-[5mm]">
        <SurveyQR
          value={QUEJA_URL}
          size={236}
          className="shrink-0 border-[1.5px] border-coral"
        />
        <div className="flex min-w-0 flex-col gap-[4.5mm]">
          <ol className="m-0 flex list-none flex-col gap-[3mm] p-0">
            {["Escanea el código", "Cuéntanos qué pasó", "Te atendemos"].map((step, i) => (
              <li key={step} className="flex items-baseline gap-[2.5mm]">
                <span className="font-serif text-[22px] italic leading-none text-gold">
                  {i + 1}
                </span>
                <span
                  className={`text-[13px] font-semibold uppercase leading-[1.1] tracking-[0.06em] ${i === 2 ? "text-coral" : ""}`}
                >
                  {step}
                </span>
              </li>
            ))}
          </ol>
          <p className="m-0 border-l border-hair-card pl-[3mm] font-serif text-[14px] italic leading-[1.3] text-body">
            Queremos que salgas con una experiencia única. Si no fue así,
            queremos saberlo ahora, no mañana.
          </p>
        </div>
      </div>

      <footer className="relative mt-[5mm] flex items-baseline justify-between gap-3 border-t border-hair-div pt-[3mm] text-[10px] uppercase tracking-[0.16em] text-label">
        <span>{PRETTY_URL}</span>
        <span>Restaurante · Panadería · Puerto Ordaz</span>
      </footer>
    </section>
  );
}

export function QuejaQrPoster() {
  return (
    <main className="lb-club-qr relative z-[1] flex min-h-dvh w-full flex-col items-center gap-6 overflow-x-auto px-4 py-12">
      <Flyer />
      <Button
        className="lb-no-print"
        variant="brand"
        size="brandMd"
        onClick={() => window.print()}
      >
        Imprimir flyer
      </Button>
      <p className="lb-no-print m-0 max-w-[52ch] text-center font-serif text-[15px] italic text-muted-ink">
        Para la imprenta, elige &ldquo;Guardar como PDF&rdquo; en el diálogo de
        impresión: el PDF sale vectorial y a tamaño real.
      </p>
    </main>
  );
}
