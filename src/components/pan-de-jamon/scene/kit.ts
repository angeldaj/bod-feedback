import * as THREE from "three";

// Materiales y texturas compartidos por todas las vistas del escenario: se
// crean una vez y se liberan juntos. Todo es low-poly de caras planas, como el
// árbol del video de referencia.

export const PALETTE = {
  tree: "#4f9b62",
  treeDark: "#2f6e4a",
  trunk: "#7a4a2a",
  snow: "#f4ecdf",
  ribbon: "#c8453a",
  gold: "#e2b25e",
  crust: "#c98638",
  crustDark: "#9a5622",
  dough: "#f1dcb0",
  ham: "#d9737a",
  raisin: "#4a2418",
  olive: "#7a8f2e",
  paper: "#8e2b24",
  bulb: "#ffd98a",
  ornaments: ["#c8553d", "#e2b25e", "#f3e6d0", "#9e2f2a", "#b8743a"],
} as const;

function canvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Cara cortada del pan de jamón: la espiral de masa, jamón, pasas y aceitunas. */
function drawSpiral(ctx: CanvasRenderingContext2D, s: number) {
  const c = s / 2;
  ctx.fillStyle = PALETTE.crustDark;
  ctx.beginPath();
  ctx.arc(c, c, c, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.dough;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.9, 0, Math.PI * 2);
  ctx.fill();
  // Espiral de Arquímedes: una banda de jamón que se enrolla hacia afuera.
  ctx.strokeStyle = PALETTE.ham;
  ctx.lineWidth = s * 0.07;
  ctx.lineCap = "round";
  ctx.beginPath();
  const turns = 3.2;
  for (let i = 0; i <= 260; i++) {
    const a = (i / 260) * turns * Math.PI * 2;
    const r = (i / 260) * c * 0.8;
    const x = c + Math.cos(a) * r;
    const y = c + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Pasas y aceitunas repartidas sobre la espiral.
  for (let i = 0; i < 26; i++) {
    const t = 0.12 + (i / 26) * 0.85;
    const a = t * turns * Math.PI * 2 + 0.9;
    const r = t * c * 0.8;
    ctx.fillStyle = i % 4 === 0 ? PALETTE.olive : PALETTE.raisin;
    ctx.beginPath();
    ctx.ellipse(c + Math.cos(a) * r, c + Math.sin(a) * r, s * 0.022, s * 0.016, a, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGlow(ctx: CanvasRenderingContext2D, s: number) {
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,255,255,0.55)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
}

function drawShadow(ctx: CanvasRenderingContext2D, s: number) {
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, "rgba(10,30,22,0.55)");
  g.addColorStop(0.6, "rgba(10,30,22,0.22)");
  g.addColorStop(1, "rgba(10,30,22,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
}

function drawStripes(ctx: CanvasRenderingContext2D, s: number) {
  ctx.fillStyle = "#fbf5ea";
  ctx.fillRect(0, 0, s, s);
  ctx.fillStyle = PALETTE.ribbon;
  for (let x = -s; x < s * 2; x += s / 2) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + s / 4, 0);
    ctx.lineTo(x + s / 4 + s / 2, s);
    ctx.lineTo(x + s / 2, s);
    ctx.fill();
  }
}

export type Kit = ReturnType<typeof createKit>;

export function createKit() {
  const tex = {
    spiral: canvasTexture(256, drawSpiral),
    glow: canvasTexture(64, drawGlow),
    shadow: canvasTexture(64, drawShadow),
    stripes: canvasTexture(64, drawStripes),
  };
  tex.stripes.wrapS = tex.stripes.wrapT = THREE.RepeatWrapping;
  tex.stripes.repeat.set(7, 1);

  const flat = (color: string) => new THREE.MeshLambertMaterial({ color, flatShading: true });
  const mat = {
    tree: flat(PALETTE.tree),
    treeDark: flat(PALETTE.treeDark),
    trunk: flat(PALETTE.trunk),
    snow: flat(PALETTE.snow),
    ribbon: flat(PALETTE.ribbon),
    // Brillo de huevo batido: un poco de especular sobre la corteza.
    crust: new THREE.MeshStandardMaterial({ color: PALETTE.crust, roughness: 0.42, flatShading: true }),
    crustDark: new THREE.MeshStandardMaterial({ color: PALETTE.crustDark, roughness: 0.5, flatShading: true }),
    paper: new THREE.MeshLambertMaterial({ color: PALETTE.paper, flatShading: true, side: THREE.DoubleSide }),
    cut: new THREE.MeshLambertMaterial({ map: tex.spiral }),
    cane: new THREE.MeshLambertMaterial({ map: tex.stripes }),
    gold: new THREE.MeshStandardMaterial({
      color: PALETTE.gold,
      emissive: "#5a3c0c",
      metalness: 0.45,
      roughness: 0.32,
      flatShading: true,
    }),
    ornament: new THREE.MeshStandardMaterial({ metalness: 0.3, roughness: 0.38, flatShading: true }),
    bulb: new THREE.MeshBasicMaterial({ color: PALETTE.bulb }),
    shadow: new THREE.MeshBasicMaterial({ map: tex.shadow, transparent: true, depthWrite: false }),
  };

  const geometries = new Set<THREE.BufferGeometry>();
  /** Registra una geometría para liberarla con el kit. */
  const keep = <G extends THREE.BufferGeometry>(g: G): G => {
    geometries.add(g);
    return g;
  };

  return {
    tex,
    mat,
    keep,
    dispose() {
      for (const g of geometries) g.dispose();
      geometries.clear();
      for (const m of Object.values(mat)) m.dispose();
      for (const t of Object.values(tex)) t.dispose();
    },
  };
}

/** Ruido determinista por posición: vértices repetidos (costuras) se mueven igual. */
export function hash3(x: number, y: number, z: number): number {
  const n = Math.sin(Math.round(x * 997) * 12.9898 + Math.round(y * 997) * 78.233 + Math.round(z * 997) * 37.719) * 43758.5453;
  return n - Math.floor(n);
}

/** Mueve cada vértice un poco para que las caras planas no se vean de fábrica. */
export function jitter(geometry: THREE.BufferGeometry, amount: number): THREE.BufferGeometry {
  const pos = geometry.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    pos.setXYZ(
      i,
      x + (hash3(x, y, z) - 0.5) * amount,
      y + (hash3(y, z, x) - 0.5) * amount,
      z + (hash3(z, x, y) - 0.5) * amount,
    );
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

/** Disco de sombra suave para apoyar un objeto en el piso. */
export function shadowDisc(kit: Kit, width: number, depth: number): THREE.Mesh {
  const geometry = kit.keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const mesh = new THREE.Mesh(geometry, kit.mat.shadow);
  mesh.scale.set(width, 1, depth);
  mesh.position.y = 0.004;
  mesh.renderOrder = -1;
  return mesh;
}
