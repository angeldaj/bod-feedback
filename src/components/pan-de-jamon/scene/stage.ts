import * as THREE from "three";

// Un solo contexto WebGL para toda la página. Cada vista (el árbol, cada pan)
// tiene su propio <canvas> 2D en el flujo normal del documento: el renderer
// dibuja la vista fuera de pantalla y la copia a ese canvas. Así no hay un
// contexto por tarjeta (los teléfonos limitan cuántos) y nada "nada" al hacer
// scroll, como pasaría con un canvas fijo encima de la página.

export interface ViewContent {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** Tamaño en píxeles CSS del canvas de la vista. */
  resize(width: number, height: number): void;
  /** `live`: animando; si no, se dibuja el cuadro fijo. */
  update(elapsed: number, dt: number, live: boolean): void;
  dispose(): void;
}

export type StageMode = "live" | "static";

type Slot = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  content: ViewContent;
  visible: boolean;
  /** Píxeles reales del canvas (CSS × dpr). */
  width: number;
  height: number;
  cssWidth: number;
  cssHeight: number;
};

/** Cuadros que se miden antes de decidir si el equipo aguanta la animación. */
const WARMUP = 30;
const SAMPLE = 90;
const SLOW_FRAME = 1 / 24;

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  /** Puntero normalizado a la ventana (−1…1), para el parallax. */
  readonly pointer = { x: 0, y: 0 };
  mode: StageMode;
  private dpr: number;
  private slots = new Set<Slot>();
  private raf = 0;
  private staticRaf = 0;
  private lastStatic = 0;
  private last = 0;
  private elapsed = 0;
  private frames = 0;
  private samples: number[] = [];
  private bufferWidth = 1;
  private bufferHeight = 1;
  private io: IntersectionObserver;
  private ro: ResizeObserver;
  private disposed = false;

  constructor(
    mode: StageMode,
    dpr: number,
    private readonly onModeChange: (mode: StageMode | "off") => void,
  ) {
    this.mode = mode;
    this.dpr = dpr;
    this.renderer = new THREE.WebGLRenderer({
      antialias: window.devicePixelRatio < 2,
      alpha: true,
      powerPreference: "low-power",
    });
    this.renderer.setPixelRatio(1);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setScissorTest(true);
    this.renderer.domElement.addEventListener("webglcontextlost", this.onContextLost);

    this.io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const slot = this.find(entry.target);
        if (!slot) continue;
        slot.visible = entry.isIntersecting;
        if (slot.visible) this.drawStatic(slot);
      }
      this.schedule();
    });
    this.ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const slot = this.find(entry.target);
        if (slot) this.measure(slot);
      }
    });
    window.addEventListener("pointermove", this.onPointer, { passive: true });
    document.addEventListener("visibilitychange", this.onVisibility);
  }

  /** Agrega una vista dibujada en `canvas`. Devuelve cómo quitarla. */
  add(canvas: HTMLCanvasElement, content: ViewContent): () => void {
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      content.dispose();
      return () => undefined;
    }
    const slot: Slot = { canvas, ctx, content, visible: false, width: 0, height: 0, cssWidth: 0, cssHeight: 0 };
    this.slots.add(slot);
    this.measure(slot);
    this.io.observe(canvas);
    this.ro.observe(canvas);
    return () => {
      this.io.unobserve(canvas);
      this.ro.unobserve(canvas);
      this.slots.delete(slot);
      content.dispose();
    };
  }

  /** Vuelve a dibujar las vistas visibles (cuadro fijo: tras un arrastre, por ejemplo). */
  requestRender = () => {
    if (this.mode === "live" || this.staticRaf || this.disposed) return;
    this.staticRaf = requestAnimationFrame((now) => {
      this.staticRaf = 0;
      const dt = this.lastStatic ? Math.min(0.05, (now - this.lastStatic) / 1000) : 1 / 60;
      this.lastStatic = now;
      for (const slot of this.slots) if (slot.visible && this.mode === "static") this.draw(slot, dt);
    });
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    cancelAnimationFrame(this.staticRaf);
    this.io.disconnect();
    this.ro.disconnect();
    window.removeEventListener("pointermove", this.onPointer);
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.renderer.domElement.removeEventListener("webglcontextlost", this.onContextLost);
    for (const slot of this.slots) slot.content.dispose();
    this.slots.clear();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  private find(target: Element): Slot | undefined {
    for (const slot of this.slots) if (slot.canvas === target) return slot;
    return undefined;
  }

  private measure(slot: Slot) {
    const rect = slot.canvas.getBoundingClientRect();
    slot.cssWidth = Math.max(1, rect.width);
    slot.cssHeight = Math.max(1, rect.height);
    slot.width = Math.max(1, Math.round(slot.cssWidth * this.dpr));
    slot.height = Math.max(1, Math.round(slot.cssHeight * this.dpr));
    if (slot.canvas.width !== slot.width) slot.canvas.width = slot.width;
    if (slot.canvas.height !== slot.height) slot.canvas.height = slot.height;
    slot.content.resize(slot.cssWidth, slot.cssHeight);
    if (slot.visible) this.drawStatic(slot);
  }

  private draw(slot: Slot, dt: number) {
    const { width, height } = slot;
    // El buffer solo crece: cambiarle el tamaño en cada vista costaría más.
    if (width > this.bufferWidth || height > this.bufferHeight) {
      this.bufferWidth = Math.max(this.bufferWidth, width);
      this.bufferHeight = Math.max(this.bufferHeight, height);
      this.renderer.setSize(this.bufferWidth, this.bufferHeight, false);
    }
    const live = this.mode === "live";
    slot.content.update(this.elapsed, dt, live);
    this.renderer.setViewport(0, 0, width, height);
    this.renderer.setScissor(0, 0, width, height);
    this.renderer.clear();
    this.renderer.render(slot.content.scene, slot.content.camera);
    // WebGL cuenta desde abajo; drawImage, desde arriba.
    slot.ctx.clearRect(0, 0, width, height);
    slot.ctx.drawImage(this.renderer.domElement, 0, this.bufferHeight - height, width, height, 0, 0, width, height);
  }

  private drawStatic(slot: Slot) {
    if (this.mode === "static" && !this.disposed) this.draw(slot, 0);
  }

  private schedule() {
    if (this.raf || this.disposed || this.mode !== "live" || document.hidden) return;
    for (const slot of this.slots) {
      if (slot.visible) {
        this.last = performance.now();
        this.raf = requestAnimationFrame(this.tick);
        return;
      }
    }
  }

  private tick = (now: number) => {
    this.raf = 0;
    // Tope de ~60 fps: en pantallas de 120 Hz no hace falta el doble de trabajo.
    if (now - this.last < 13) {
      this.raf = requestAnimationFrame(this.tick);
      return;
    }
    const raw = (now - this.last) / 1000;
    this.last = now;
    const dt = Math.min(0.05, Math.max(0, raw));
    this.elapsed += dt;
    for (const slot of this.slots) if (slot.visible) this.draw(slot, dt);
    this.watch(raw);
    this.schedule();
  };

  /** Si el equipo no llega a ~24 fps, baja la resolución y luego deja el cuadro fijo. */
  private watch(frameTime: number) {
    if (this.mode !== "live") return;
    this.frames += 1;
    if (this.frames <= WARMUP) return;
    this.samples.push(frameTime);
    if (this.samples.length < SAMPLE) return;
    const sorted = [...this.samples].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    this.samples = [];
    this.frames = 0;
    if (median <= SLOW_FRAME) return;
    if (this.dpr > 1) {
      this.dpr = 1;
      for (const slot of this.slots) this.measure(slot);
      return;
    }
    this.setMode("static");
  }

  private setMode(mode: StageMode) {
    this.mode = mode;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.onModeChange(mode);
    for (const slot of this.slots) if (slot.visible) this.drawStatic(slot);
    this.schedule();
  }

  private onPointer = (e: PointerEvent) => {
    this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    this.pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };

  private onVisibility = () => {
    if (document.hidden) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    } else {
      this.schedule();
    }
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.disposed = true;
    this.onModeChange("off");
  };
}
