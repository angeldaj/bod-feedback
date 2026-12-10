import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { BreadVariant } from "./bread-variants";
import { breadBounds, createBread } from "./build-bread";
import { jitter, PALETTE, shadowDisc, type Kit } from "./kit";
import type { ViewContent } from "./stage";
import {
  breadDrop,
  CANES,
  LIGHTS,
  loopTime,
  ORNAMENTS,
  popScale,
  ribbonProgress,
  STATIC_TIME,
  twinkle,
} from "./timeline";

// La escena del encabezado: árbol low-poly sobre una base nevada, la cinta que
// lo envuelve, luces, esferas y bastones que aparecen, y los panes de jamón
// que caen al pie como regalos. Se repite según `timeline.ts`.

const TIERS = [
  { y: 0.28, r: 1.25, h: 1.15 },
  { y: 0.88, r: 1.02, h: 1.05 },
  { y: 1.44, r: 0.8, h: 0.95 },
  { y: 1.95, r: 0.56, h: 0.85 },
] as const;
const TREE_TOP = 2.8;

/** Radio de la copa a la altura `y` (el escalón más ancho que la cubre). */
function treeRadius(y: number): number {
  let r = 0;
  for (const t of TIERS) {
    if (y >= t.y && y <= t.y + t.h) r = Math.max(r, t.r * (1 - (y - t.y) / t.h));
  }
  return r;
}

function buildTree(kit: Kit): THREE.Group {
  const tiers = TIERS.map((t, i) =>
    new THREE.ConeGeometry(t.r, t.h, 8, 2).rotateY(i * 0.4).translate(0, t.y + t.h / 2, 0).toNonIndexed(),
  );
  const crown = jitter(mergeGeometries(tiers), 0.07);
  for (const t of tiers) t.dispose();
  const trunk = new THREE.CylinderGeometry(0.16, 0.2, 0.4, 6).translate(0, 0.2, 0);
  const group = new THREE.Group();
  group.add(new THREE.Mesh(kit.keep(crown), kit.mat.tree), new THREE.Mesh(kit.keep(trunk), kit.mat.trunk));
  return group;
}

function buildStar(kit: Kit): THREE.Mesh {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 0.11 : 0.27;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 1,
  }).center();
  const star = new THREE.Mesh(kit.keep(geometry), kit.mat.gold);
  star.position.y = TREE_TOP + 0.22;
  return star;
}

/** Hélice alrededor del árbol, por fuera de la copa. */
function helix(from: number, to: number, turns: number, phase: number, offset: number, samples: number): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const y = from + (to - from) * u;
    const a = phase + u * turns * Math.PI * 2;
    const r = treeRadius(y) + offset;
    points.push(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r));
  }
  return points;
}

/** Base nevada con borde ondulado, como la repisa de la referencia. */
function buildGround(kit: Kit): THREE.Group {
  const shape = new THREE.Shape();
  const steps = 160;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const bump = 0.1 * Math.abs(Math.sin(a * 13));
    const x = Math.cos(a) * (4.6 + bump);
    const z = Math.sin(a) * (2.9 + bump);
    if (i === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  }
  const depth = 0.32;
  const slab = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 1, curveSegments: 1 })
    .rotateX(-Math.PI / 2)
    .translate(0, -depth - 0.06, 0);
  const mounds = [
    [-1.9, 1.5, 0.5],
    [2.3, 1.7, 0.42],
    [-3.2, -0.4, 0.6],
    [3.4, -0.2, 0.55],
    [0.4, 2.3, 0.35],
  ].map(([x, z, s]) =>
    new THREE.IcosahedronGeometry(s, 0).scale(1.6, 0.4, 1.2).translate(x, 0, z),
  );
  const snow = mergeGeometries([slab, ...mounds]);
  slab.dispose();
  for (const m of mounds) m.dispose();
  const group = new THREE.Group();
  group.add(new THREE.Mesh(kit.keep(snow), kit.mat.snow));
  return group;
}

function buildBackTrees(kit: Kit): THREE.Mesh {
  const spots = [
    [-2.6, -1.3, 2.3],
    [2.7, -1.2, 2.5],
    [-3.7, -2.1, 2.9],
    [3.8, -2.0, 2.7],
    [-1.5, -2.4, 1.9],
    [1.7, -2.5, 2.1],
    [-4.3, -0.6, 1.6],
    [4.4, -0.5, 1.7],
  ];
  const parts = spots.flatMap(([x, z, h], i) => [
    new THREE.ConeGeometry(h * 0.27, h * 0.62, 7, 2).rotateY(i).translate(x, h * 0.31, z).toNonIndexed(),
    new THREE.ConeGeometry(h * 0.2, h * 0.55, 7, 2).rotateY(i + 0.5).translate(x, h * 0.66, z).toNonIndexed(),
  ]);
  const geometry = jitter(mergeGeometries(parts), 0.06);
  for (const p of parts) p.dispose();
  return new THREE.Mesh(kit.keep(geometry), kit.mat.treeDark);
}

function buildCane(kit: Kit): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.16, 0),
    new THREE.Vector3(0, 0.08, 0),
    new THREE.Vector3(0, 0.15, 0),
    new THREE.Vector3(0.05, 0.2, 0),
    new THREE.Vector3(0.11, 0.17, 0),
    new THREE.Vector3(0.12, 0.11, 0),
  ]);
  return kit.keep(new THREE.TubeGeometry(curve, 24, 0.024, 6));
}

type Placed = { position: THREE.Vector3; angle: number };

/** Puntos sobre la copa, de cara a la cámara. */
function onTree(count: number, from: number, to: number, seed: number, outward: number): Placed[] {
  const out: Placed[] = [];
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count;
    const y = from + (to - from) * u;
    const angle = Math.sin(i * 2.399 + seed) * 1.5;
    const r = treeRadius(y) + outward;
    out.push({ position: new THREE.Vector3(Math.sin(angle) * r, y, Math.cos(angle) * r), angle });
  }
  return out;
}

// Yaw negativo: el extremo cortado (la espiral) mira hacia la cámara.
const BREAD_SPOTS = [
  { x: -1.55, z: 1.15, yaw: -0.75 },
  { x: 1.5, z: 1.15, yaw: -0.2 },
  { x: -0.45, z: 1.95, yaw: -0.55 },
  { x: 0.95, z: 2.05, yaw: -0.95 },
  { x: -2.5, z: 0.45, yaw: -0.4 },
] as const;

const SNOW_COUNT = 240;
const SNOW_BOX = { x: 6, y: 6, z: 3.5 };

export function createHeroView(kit: Kit, breads: Exclude<BreadVariant, "combo">[], pointer: { x: number; y: number }): ViewContent {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);

  scene.add(new THREE.HemisphereLight("#fff1d6", "#1d4a37", 1.6));
  const key = new THREE.DirectionalLight("#ffe2b8", 2.4);
  key.position.set(3, 6, 5);
  const rim = new THREE.DirectionalLight("#ff9d6b", 1.1);
  rim.position.set(-4, 3, -3);
  scene.add(key, rim);

  scene.add(buildGround(kit), buildBackTrees(kit), buildTree(kit));
  const treeShadow = shadowDisc(kit, 3.4, 2.6);
  scene.add(treeShadow);
  const star = buildStar(kit);
  scene.add(star);

  const ribbonGeometry = kit.keep(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix(0.35, TREE_TOP - 0.1, 3, 0.4, 0.1, 120)), 260, 0.03, 5),
  );
  const ribbon = new THREE.Mesh(ribbonGeometry, kit.mat.ribbon);
  const ribbonIndexCount = ribbonGeometry.index?.count ?? 0;
  scene.add(ribbon);

  // Luces: un foco por bombillo (instanciado) y un halo aditivo por punto.
  const lightSpots = helix(0.45, 2.6, 2.6, Math.PI + 0.4, 0.05, 25);
  const bulbs = new THREE.InstancedMesh(kit.keep(new THREE.IcosahedronGeometry(0.045, 0)), kit.mat.bulb, lightSpots.length);
  const glowPositions = new Float32Array(lightSpots.length * 3);
  lightSpots.forEach((p, i) => p.toArray(glowPositions, i * 3));
  const glowGeometry = kit.keep(new THREE.BufferGeometry());
  glowGeometry.setAttribute("position", new THREE.BufferAttribute(glowPositions, 3));
  const glowColors = new Float32Array(lightSpots.length * 3);
  glowGeometry.setAttribute("color", new THREE.BufferAttribute(glowColors, 3));
  const glowMaterial = new THREE.PointsMaterial({
    size: 0.6,
    map: kit.tex.glow,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const glows = new THREE.Points(glowGeometry, glowMaterial);
  bulbs.frustumCulled = false;
  glows.frustumCulled = false;
  scene.add(bulbs, glows);

  const ornamentSpots = onTree(14, 0.5, 2.45, 0.7, 0.04);
  const ornaments = new THREE.InstancedMesh(kit.keep(new THREE.IcosahedronGeometry(0.1, 1)), kit.mat.ornament, ornamentSpots.length);
  const color = new THREE.Color();
  ornamentSpots.forEach((_, i) => ornaments.setColorAt(i, color.set(PALETTE.ornaments[i % PALETTE.ornaments.length])));
  ornaments.frustumCulled = false;
  scene.add(ornaments);

  const caneGeometry = buildCane(kit);
  const canes = onTree(4, 0.7, 2.1, 2.2, 0.06).map(({ position, angle }) => {
    const cane = new THREE.Mesh(caneGeometry, kit.mat.cane);
    cane.position.copy(position);
    cane.rotation.set(0, angle + Math.PI / 2, -0.25);
    scene.add(cane);
    return cane;
  });

  const dropped = breads.map((variant, i) => {
    const spot = BREAD_SPOTS[i % BREAD_SPOTS.length];
    const holder = new THREE.Group();
    const bread = createBread(kit, variant);
    bread.scale.setScalar(variant === "panettone" ? 0.95 : 0.9);
    holder.add(bread);
    holder.position.set(spot.x, 0, spot.z);
    holder.rotation.y = spot.yaw;
    const size = breadBounds(bread).getSize(new THREE.Vector3());
    const shadow = shadowDisc(kit, size.x * 1.5, size.z * 1.9);
    shadow.position.set(spot.x, 0.004, spot.z);
    shadow.rotation.y = spot.yaw;
    scene.add(holder, shadow);
    return { holder, shadow, shadowScale: shadow.scale.clone() };
  });

  // Nieve: un buffer de puntos que cae y se recicla arriba.
  const snowPositions = new Float32Array(SNOW_COUNT * 3);
  const snowSpeed = new Float32Array(SNOW_COUNT);
  for (let i = 0; i < SNOW_COUNT; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 2 * SNOW_BOX.x;
    snowPositions[i * 3 + 1] = Math.random() * SNOW_BOX.y;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 2 * SNOW_BOX.z;
    snowSpeed[i] = 0.25 + Math.random() * 0.35;
  }
  const snowGeometry = kit.keep(new THREE.BufferGeometry());
  snowGeometry.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
  const snowMaterial = new THREE.PointsMaterial({
    size: 0.08,
    map: kit.tex.glow,
    color: "#fffaf0",
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const snow = new THREE.Points(snowGeometry, snowMaterial);
  snow.frustumCulled = false;
  scene.add(snow);

  const matrix = new THREE.Matrix4();
  const quaternion = new THREE.Quaternion();
  const scaleV = new THREE.Vector3();
  const look = new THREE.Vector3(0, 1.2, 0);
  const smooth = { x: 0, y: 0 };
  let aspect = 1;

  function setInstance(mesh: THREE.InstancedMesh, i: number, position: THREE.Vector3, s: number) {
    matrix.compose(position, quaternion, scaleV.setScalar(Math.max(s, 0.0001)));
    mesh.setMatrixAt(i, matrix);
  }

  function placeCamera(elapsed: number) {
    const fovHalf = THREE.MathUtils.degToRad(camera.fov / 2);
    // En pantallas anchas se mira más abajo para no cortar el borde nevado.
    const wide = aspect > 1.6;
    look.y = wide ? 1.05 : 1.2;
    const fitHeight = wide ? 4.9 : 4.5;
    const fitWidth = aspect < 1 ? 4.3 : 6.4;
    const distance = Math.max(fitHeight / 2 / Math.tan(fovHalf), fitWidth / 2 / (Math.tan(fovHalf) * aspect));
    const yaw = smooth.x * 0.22 + Math.sin(elapsed * 0.23) * 0.07;
    const lift = 0.2 + smooth.y * 0.05;
    camera.position.set(Math.sin(yaw) * distance, look.y + distance * lift, Math.cos(yaw) * distance);
    camera.lookAt(look);
  }

  return {
    scene,
    camera,
    resize(width, height) {
      aspect = width / Math.max(1, height);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    },
    update(elapsed, dt, live) {
      const t = live ? loopTime(elapsed) : STATIC_TIME;
      smooth.x += (pointer.x - smooth.x) * Math.min(1, dt * 3);
      smooth.y += (pointer.y - smooth.y) * Math.min(1, dt * 3);
      placeCamera(live ? elapsed : 0);

      ribbon.geometry.setDrawRange(0, Math.floor((ribbonIndexCount * ribbonProgress(t)) / 3) * 3);
      ribbon.visible = ribbonProgress(t) > 0.001;

      star.rotation.y = live ? elapsed * 0.8 : 0.4;
      const starPulse = 1 + 0.06 * Math.sin(elapsed * 2.4);
      star.scale.setScalar(live ? starPulse : 1);

      lightSpots.forEach((p, i) => {
        const s = popScale(t, LIGHTS, i);
        setInstance(bulbs, i, p, s);
        const glow = Math.min(1, s) * (live ? twinkle(elapsed, i) : 0.9);
        glowColors[i * 3] = glow;
        glowColors[i * 3 + 1] = glow * 0.78;
        glowColors[i * 3 + 2] = glow * 0.42;
      });
      bulbs.instanceMatrix.needsUpdate = true;
      glowGeometry.getAttribute("color").needsUpdate = true;

      ornamentSpots.forEach((o, i) => setInstance(ornaments, i, o.position, popScale(t, ORNAMENTS, i)));
      ornaments.instanceMatrix.needsUpdate = true;

      canes.forEach((cane, i) => cane.scale.setScalar(Math.max(popScale(t, CANES, i), 0.0001)));

      dropped.forEach(({ holder, shadow, shadowScale }, i) => {
        const { lift, scale } = breadDrop(t, i);
        holder.position.y = lift;
        holder.scale.setScalar(Math.max(scale, 0.0001));
        holder.rotation.z = lift * 0.12;
        const near = Math.max(0, 1 - lift / 3) * scale;
        shadow.scale.set(shadowScale.x * near, 1, shadowScale.z * near);
      });

      if (live) {
        for (let i = 0; i < SNOW_COUNT; i++) {
          let y = snowPositions[i * 3 + 1] - snowSpeed[i] * dt;
          if (y < 0) y += SNOW_BOX.y;
          snowPositions[i * 3 + 1] = y;
          snowPositions[i * 3] += Math.sin(elapsed * 0.9 + i) * dt * 0.08;
        }
        snowGeometry.getAttribute("position").needsUpdate = true;
      }
    },
    dispose() {
      glowMaterial.dispose();
      snowMaterial.dispose();
      bulbs.dispose();
      ornaments.dispose();
    },
  };
}
