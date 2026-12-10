"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { breadVariant, heroBreads } from "./bread-variants";
import type { ChristmasStage, StageStatus } from "./runtime";

type StageState = { status: StageStatus | "loading"; stage: ChristmasStage | null };

const StageContext = createContext<StageState>({ status: "off", stage: null });

/**
 * Carga el escenario 3D cuando el navegador queda libre. Mientras tanto (y si
 * no hay WebGL) la tienda funciona igual: el 3D es solo decoración.
 */
export function ChristmasStageProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StageState>({ status: "loading", stage: null });

  useEffect(() => {
    let alive = true;
    let stage: ChristmasStage | null = null;
    const start = () => {
      import("./runtime")
        .then(({ createChristmasStage }) => {
          if (!alive) return;
          stage = createChristmasStage((status) => {
            if (alive) setState((current) => ({ ...current, status }));
          });
          setState({ status: stage ? stage.status : "off", stage });
        })
        .catch(() => {
          if (alive) setState({ status: "off", stage: null });
        });
    };
    const idle = typeof window.requestIdleCallback === "function";
    const handle = idle ? window.requestIdleCallback(start, { timeout: 1500 }) : window.setTimeout(start, 300);
    return () => {
      alive = false;
      if (idle) window.cancelIdleCallback(handle);
      else window.clearTimeout(handle);
      stage?.dispose();
    };
  }, []);

  return <StageContext.Provider value={state}>{children}</StageContext.Provider>;
}

/** Estado del escenario: `off` si no hay 3D y hay que mostrar fotos. */
export function useStageStatus() {
  return useContext(StageContext).status;
}

/** Canvas del árbol navideño con los panes del catálogo al pie. */
export function HeroCanvas({ productNames, className }: { productNames: string[]; className?: string }) {
  const { stage } = useContext(StageContext);
  const ref = useRef<HTMLCanvasElement>(null);
  const key = productNames.join("|");

  useEffect(() => {
    const canvas = ref.current;
    if (!stage || !canvas || stage.status === "off") return;
    return stage.mountHero(canvas, heroBreads(key ? key.split("|") : []));
  }, [stage, key]);

  return <canvas ref={ref} aria-hidden="true" className={className} />;
}

/** Un pan 3D girando; `draggable` para girarlo con el dedo (diálogo). */
export function BreadCanvas({
  name,
  draggable = false,
  phase,
  className,
}: {
  name: string;
  draggable?: boolean;
  phase?: number;
  className?: string;
}) {
  const { stage } = useContext(StageContext);
  const ref = useRef<HTMLCanvasElement>(null);
  const variant = breadVariant(name);

  useEffect(() => {
    const canvas = ref.current;
    if (!stage || !canvas || stage.status === "off") return;
    return stage.mountBread(canvas, variant, { draggable, phase });
  }, [stage, variant, draggable, phase]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`${className ?? ""} ${draggable ? "cursor-grab active:cursor-grabbing" : ""}`}
    />
  );
}
