"use client";

import { type RefObject, useEffect } from "react";

/** Capas que se desplazan con el parallax (las que tienen `--d` distinto de 0). */
const MOVING = ".villa-piece, .villa-halo, .villa-smoke";

/** Cambio mínimo de inclinación que se toma en cuenta: el sensor tiembla solo. */
const TILT_DEADZONE = 0.04;

/**
 * Mueve la villa con el mouse (o inclinando el teléfono): escribe --px y --py
 * (entre -1 y 1, suavizados) en cada capa que se mueve, y cada una se desplaza
 * según su profundidad. Se escribe en las capas y no en la villa para que el
 * navegador no recalcule los copos ni los puestos en cada cuadro.
 *
 * Solo trabaja mientras la villa está en pantalla y se detiene cuando llega al
 * destino; con "reducir movimiento" no se mueve. Además, cuando la villa sale
 * de pantalla le pone `villa-world--paused`, que congela sus animaciones.
 */
export function useParallax(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Las capas de la villa son fijas: se buscan una vez. Los puestos del
    // mostrador (--d: 0) no se mueven y quedan fuera.
    const layers = still
      ? []
      : Array.from(el.querySelectorAll<HTMLElement>(MOVING)).filter(
          (node) => (parseFloat(getComputedStyle(node).getPropertyValue("--d")) || 0) !== 0,
        );

    const target = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    let frame = 0;
    let visible = false;

    const settled = () => Math.abs(target.x - now.x) < 0.001 && Math.abs(target.y - now.y) < 0.001;

    const tick = () => {
      if (!visible) {
        frame = 0;
        return;
      }
      now.x += (target.x - now.x) * 0.08;
      now.y += (target.y - now.y) * 0.08;
      const px = now.x.toFixed(4);
      const py = now.y.toFixed(4);
      for (const node of layers) {
        node.style.setProperty("--px", px);
        node.style.setProperty("--py", py);
      }
      frame = settled() ? 0 : requestAnimationFrame(tick);
    };
    const start = () => {
      if (visible && !frame && !settled()) frame = requestAnimationFrame(tick);
    };
    const aim = (x: number, y: number) => {
      target.x = Math.max(-1, Math.min(1, x));
      target.y = Math.max(-1, Math.min(1, y));
      start();
    };

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      aim((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    };
    // Teléfono inclinado: gamma es izquierda/derecha y beta adelante/atrás
    // (se toma ~45° como la posición normal de lectura). Los temblores
    // pequeños se ignoran; si no, la animación nunca terminaría.
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      const x = Math.max(-1, Math.min(1, e.gamma / 25));
      const y = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
      if (Math.abs(x - target.x) < TILT_DEADZONE && Math.abs(y - target.y) < TILT_DEADZONE) return;
      aim(x, y);
    };

    // Con un poco de margen, para que la villa ya esté animada al asomarse.
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        el.classList.toggle("villa-world--paused", !visible);
        start();
      },
      { rootMargin: "120px 0px" },
    );
    observer.observe(el);
    if (!still) {
      window.addEventListener("pointermove", onPointer, { passive: true });
      window.addEventListener("deviceorientation", onTilt, { passive: true });
    }
    return () => {
      observer.disconnect();
      el.classList.remove("villa-world--paused");
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("deviceorientation", onTilt);
      cancelAnimationFrame(frame);
    };
  }, [ref]);
}
