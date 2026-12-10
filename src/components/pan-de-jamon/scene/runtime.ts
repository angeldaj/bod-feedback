import type { BreadVariant } from "./bread-variants";
import { createBreadView } from "./build-bread-view";
import { createHeroView } from "./build-hero";
import { createKit } from "./kit";
import { Stage, type StageMode } from "./stage";

// Punto de entrada que se carga aparte (import dinámico): three.js solo baja
// cuando la tienda ya funciona.

export type StageStatus = StageMode | "off";

export type ChristmasStage = {
  status: StageStatus;
  mountHero(canvas: HTMLCanvasElement, breads: Exclude<BreadVariant, "combo">[]): () => void;
  mountBread(canvas: HTMLCanvasElement, variant: BreadVariant, options?: { draggable?: boolean; phase?: number }): () => void;
  dispose(): void;
};

/** Equipos modestos: pocos núcleos y poca memoria. */
function lowEnd(): boolean {
  const cores = navigator.hardwareConcurrency ?? 8;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  return cores <= 4 && memory <= 2;
}

export function createChristmasStage(onStatus: (status: StageStatus) => void): ChristmasStage | null {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const weak = lowEnd();
  const mode: StageMode = reduce || weak ? "static" : "live";
  const dpr = Math.min(window.devicePixelRatio || 1, weak ? 1 : 1.5);

  // Sin WebGL el renderer lanza: la tienda sigue con las fotos.
  let stage: Stage;
  try {
    stage = new Stage(mode, dpr, onStatus);
  } catch {
    return null;
  }
  const kit = createKit();

  return {
    get status() {
      return stage.mode;
    },
    mountHero(canvas, breads) {
      return stage.add(canvas, createHeroView(kit, breads, stage.pointer));
    },
    mountBread(canvas, variant, options = {}) {
      return stage.add(
        canvas,
        createBreadView(kit, variant, {
          dragTarget: options.draggable ? canvas : undefined,
          phase: options.phase,
          requestRender: stage.requestRender,
        }),
      );
    },
    dispose() {
      stage.dispose();
      kit.dispose();
    },
  };
}
