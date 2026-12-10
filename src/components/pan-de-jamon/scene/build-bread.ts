import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { BreadVariant } from "./bread-variants";
import { jitter, type Kit } from "./kit";

// Panes modelados con código, apoyados en y = 0 y centrados en el origen.
// Cada variante se arma una vez por kit; las vistas reciben clones que
// comparten geometría y materiales.

const FLAT_Y = 0.78;
const END = 0.84;

/** Pan de jamón: rollo aplastado, trenza encima y un extremo cortado con la espiral. */
function loaf(kit: Kit, length: number, radius: number): THREE.Group {
  const profile = (x: number) => END + (1 - END) * (1 - ((2 * x) / length) ** 2);
  const floor = -radius * FLAT_Y * 0.55;

  const body = new THREE.CylinderGeometry(radius, radius, length, 10, 6, true).rotateZ(Math.PI / 2);
  const cap = new THREE.SphereGeometry(radius, 10, 5, Math.PI / 2, Math.PI * 2, 0, Math.PI / 2).rotateZ(Math.PI / 2);
  for (const [g, isCap] of [
    [body, false],
    [cap, true],
  ] as const) {
    const pos = g.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      if (isCap) x = -length / 2 + x * 0.55;
      const f = isCap ? END : profile(x);
      pos.setXYZ(i, x, Math.max(floor, pos.getY(i) * f * FLAT_Y), pos.getZ(i) * f);
    }
  }
  const shell = jitter(mergeGeometries([body.toNonIndexed(), cap.toNonIndexed()]), radius * 0.06);
  body.dispose();
  cap.dispose();
  shell.translate(0, -floor, 0);

  const cutGeometry = new THREE.CircleGeometry(radius * END * 0.97, 20).rotateY(Math.PI / 2);
  const cutPos = cutGeometry.getAttribute("position");
  for (let i = 0; i < cutPos.count; i++) cutPos.setY(i, Math.max(floor, cutPos.getY(i) * FLAT_Y));
  cutGeometry.translate(length / 2 + 0.003, -floor, 0);

  // Rejilla de tiras cruzadas sobre el lomo, como el pan de jamón de panadería.
  const strips: THREE.BufferGeometry[] = [];
  const n = Math.max(4, Math.round(length / 0.26));
  const center = -floor;
  for (const tilt of [0.5, -0.5]) {
    for (let i = 0; i < n; i++) {
      const x = -length * 0.38 + (i * length * 0.76) / (n - 1);
      const arc = 2.3;
      strips.push(
        new THREE.TorusGeometry(radius * profile(x) * 1.01, radius * 0.075, 3, 9, arc)
          .rotateZ(Math.PI / 2 - arc / 2)
          .rotateY(Math.PI / 2)
          .scale(1, FLAT_Y, 1)
          .rotateY(tilt)
          .translate(x, center, 0),
      );
    }
  }
  const braid = mergeGeometries(strips);
  for (const p of strips) p.dispose();

  const group = new THREE.Group();
  group.add(
    new THREE.Mesh(kit.keep(shell), kit.mat.crust),
    new THREE.Mesh(kit.keep(braid), kit.mat.crustDark),
    new THREE.Mesh(kit.keep(cutGeometry), kit.mat.cut),
  );
  return group;
}

/** Lazo rojo alrededor del pan especial. */
function ribbonTie(kit: Kit, radius: number): THREE.Group {
  const center = radius * FLAT_Y * 0.55;
  const band = new THREE.TorusGeometry(radius * 1.01, radius * 0.07, 4, 16).rotateY(Math.PI / 2).scale(1, FLAT_Y, 1);
  band.translate(0, center, 0);
  const loopL = new THREE.TorusGeometry(radius * 0.26, radius * 0.08, 4, 10).rotateY(Math.PI / 2).rotateX(0.5);
  const loopR = loopL.clone().rotateX(-1);
  const top = center + radius * FLAT_Y + radius * 0.12;
  loopL.translate(0, top, -radius * 0.18);
  loopR.translate(0, top, radius * 0.18);
  const tie = mergeGeometries([band, loopL, loopR]);
  for (const g of [band, loopL, loopR]) g.dispose();
  const group = new THREE.Group();
  group.add(new THREE.Mesh(kit.keep(tie), kit.mat.ribbon));
  return group;
}

/** Panettone: capacillo de papel, copa dorada con corte en cruz y cinta dorada. */
function panettone(kit: Kit): THREE.Group {
  const paper = jitter(new THREE.CylinderGeometry(0.45, 0.42, 0.5, 12, 1, true), 0.015).translate(0, 0.25, 0);
  const dome = jitter(
    new THREE.SphereGeometry(0.5, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.96, 0.72, 0.96),
    0.03,
  ).translate(0, 0.47, 0);
  const crossA = new THREE.BoxGeometry(0.5, 0.05, 0.07).translate(0, 0.83, 0);
  const crossB = crossA.clone().rotateY(Math.PI / 2);
  const cross = mergeGeometries([crossA, crossB]);
  crossA.dispose();
  crossB.dispose();
  const band = new THREE.TorusGeometry(0.44, 0.022, 4, 20).rotateX(Math.PI / 2).translate(0, 0.2, 0);

  const group = new THREE.Group();
  group.add(
    new THREE.Mesh(kit.keep(paper), kit.mat.paper),
    new THREE.Mesh(kit.keep(dome), kit.mat.crust),
    new THREE.Mesh(kit.keep(cross), kit.mat.crustDark),
    new THREE.Mesh(kit.keep(band), kit.mat.gold),
  );
  return group;
}

function build(kit: Kit, variant: BreadVariant): THREE.Group {
  switch (variant) {
    case "pequeno":
      return loaf(kit, 1.0, 0.3);
    case "especial": {
      const group = loaf(kit, 1.5, 0.38);
      group.add(ribbonTie(kit, 0.38));
      return group;
    }
    case "panettone":
      return panettone(kit);
    case "combo": {
      const group = new THREE.Group();
      const bread = loaf(kit, 1.4, 0.36);
      bread.position.set(-0.5, 0, 0.4);
      bread.rotation.y = -0.35;
      const cake = panettone(kit);
      cake.position.set(0.85, 0, -0.45);
      group.add(bread, cake);
      return group;
    }
    default:
      return loaf(kit, 1.5, 0.36);
  }
}

const templates = new WeakMap<Kit, Map<BreadVariant, THREE.Group>>();

/** Un pan listo para agregar a una escena (comparte geometría con los demás de su tipo). */
export function createBread(kit: Kit, variant: BreadVariant): THREE.Group {
  let byVariant = templates.get(kit);
  if (!byVariant) {
    byVariant = new Map();
    templates.set(kit, byVariant);
  }
  let template = byVariant.get(variant);
  if (!template) {
    template = build(kit, variant);
    byVariant.set(variant, template);
  }
  return template.clone();
}

/** Tamaño del pan en planta, para su sombra y para encuadrarlo. */
export function breadBounds(bread: THREE.Object3D): THREE.Box3 {
  return new THREE.Box3().setFromObject(bread);
}
