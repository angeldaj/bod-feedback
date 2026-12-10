import * as THREE from "three";
import type { BreadVariant } from "./bread-variants";
import { breadBounds, createBread } from "./build-bread";
import { shadowDisc, type Kit } from "./kit";
import type { ViewContent } from "./stage";

/**
 * Un pan girando sobre su sombra: la miniatura de la tarjeta y, con
 * `dragTarget`, el pan grande del diálogo que se gira con el dedo.
 */
export function createBreadView(
  kit: Kit,
  variant: BreadVariant,
  options: { dragTarget?: HTMLElement; requestRender: () => void; phase?: number },
): ViewContent {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight("#fff1d6", "#1d4a37", 1.8));
  const key = new THREE.DirectionalLight("#ffe2b8", 2.6);
  key.position.set(2.5, 4, 3.5);
  const rim = new THREE.DirectionalLight("#ff9d6b", 1.2);
  rim.position.set(-3, 2, -2.5);
  scene.add(key, rim);

  const bread = createBread(kit, variant);
  const box = breadBounds(bread);
  const center = box.getCenter(new THREE.Vector3());
  bread.position.set(-center.x, 0, -center.z);
  const turntable = new THREE.Group();
  turntable.add(bread);
  const size = box.getSize(new THREE.Vector3());
  const footprint = Math.max(size.x, size.z);
  turntable.add(shadowDisc(kit, footprint * 1.25, footprint * 1.25));
  scene.add(turntable);

  const radius = box.getBoundingSphere(new THREE.Sphere()).radius;
  const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 40);
  const look = new THREE.Vector3(0, size.y * 0.42, 0);
  let aspect = 1;

  // Arrastre con inercia; el giro automático sigue de fondo.
  let drag = 0;
  let velocity = 0;
  let pointerX: number | null = null;
  const target = options.dragTarget;
  const onDown = (e: PointerEvent) => {
    pointerX = e.clientX;
    velocity = 0;
    target?.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    if (pointerX === null) return;
    const dx = (e.clientX - pointerX) * 0.012;
    pointerX = e.clientX;
    drag += dx;
    velocity = dx * 60;
    options.requestRender();
  };
  const onUp = () => {
    pointerX = null;
  };
  if (target) {
    target.style.touchAction = "pan-y";
    target.addEventListener("pointerdown", onDown);
    target.addEventListener("pointermove", onMove);
    target.addEventListener("pointerup", onUp);
    target.addEventListener("pointercancel", onUp);
  }

  return {
    scene,
    camera,
    resize(width, height) {
      aspect = width / Math.max(1, height);
      camera.aspect = aspect;
      const fovHalf = THREE.MathUtils.degToRad(camera.fov / 2);
      const fit = Math.max(1, 1 / aspect);
      const distance = ((radius * 0.98) / Math.sin(fovHalf)) * fit;
      camera.position.set(0, look.y + distance * 0.42, distance * 0.91);
      camera.lookAt(look);
      camera.updateProjectionMatrix();
    },
    update(elapsed, dt, live) {
      if (pointerX === null && Math.abs(velocity) > 0.01) {
        drag += velocity * dt;
        velocity *= Math.max(0, 1 - dt * 3.5);
        if (!live) options.requestRender();
      }
      turntable.rotation.y = (options.phase ?? 0) + (live ? elapsed * 0.55 : -0.5) + drag;
    },
    dispose() {
      if (!target) return;
      target.removeEventListener("pointerdown", onDown);
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerup", onUp);
      target.removeEventListener("pointercancel", onUp);
    },
  };
}
