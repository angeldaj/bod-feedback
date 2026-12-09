/** Shared audio bus for native games and optional UI feedback. No downloads. */
let context: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = false;
let volume = 0.34;
let initialized = false;

function preferences() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  try {
    enabled = localStorage.getItem("club-sound") === "on";
    const saved = localStorage.getItem("club-sound-volume");
    const parsed = saved === null ? NaN : Number(saved);
    if (Number.isFinite(parsed)) volume = Math.min(0.7, Math.max(0, parsed));
  } catch {
    /* Storage is optional. */
  }
}

export function soundState() {
  preferences();
  return { enabled, volume };
}

function setupAudio() {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  try {
    if (!context) {
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = enabled ? volume : 0;
      master.connect(context.destination);
    }
    if (context.state === "suspended")
      void context.resume().catch(() => undefined);
    return { context, master: master! };
  } catch {
    return null;
  }
}

export function getClubAudio() {
  preferences();
  return enabled ? setupAudio() : null;
}

export function clubAudioDestination(audio: AudioContext): AudioNode {
  return context === audio && master ? master : audio.destination;
}

export function setSound(on: boolean) {
  preferences();
  enabled = on;
  try {
    localStorage.setItem("club-sound", on ? "on" : "off");
  } catch {
    /* Optional. */
  }
  const bus = on
    ? setupAudio()
    : context && master
      ? { context, master }
      : null;
  if (bus)
    bus.master.gain.setTargetAtTime(
      on ? volume : 0,
      bus.context.currentTime,
      0.025,
    );
  if (on) cue("open");
}

export function setVolume(value: number) {
  if (!Number.isFinite(value)) return;
  volume = Math.min(0.7, Math.max(0, value));
  if (master && context)
    master.gain.setTargetAtTime(
      enabled ? volume : 0,
      context.currentTime,
      0.025,
    );
  try {
    localStorage.setItem("club-sound-volume", String(volume));
  } catch {
    /* Optional. */
  }
}

export function cue(
  kind: "tap" | "open" | "flip" | "wallet" | "success" | "error" = "tap",
) {
  if (typeof document === "undefined" || document.hidden) return;
  const bus = getClubAudio();
  if (!bus) return;
  const { context: audio, master: output } = bus;
  const tones = {
    tap: [620],
    open: [392, 587],
    flip: [210, 340],
    wallet: [523, 659, 784],
    success: [523, 659, 784, 1046],
    error: [190, 145],
  }[kind];
  tones.forEach((frequency, i) => {
    const oscillator = audio.createOscillator(),
      gain = audio.createGain(),
      at = audio.currentTime + i * 0.055;
    oscillator.type = kind === "flip" ? "sine" : "triangle";
    oscillator.frequency.setValueAtTime(frequency, at);
    oscillator.frequency.exponentialRampToValueAtTime(
      frequency * 0.85,
      at + 0.09,
    );
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(
      kind === "tap" ? 0.06 : 0.11,
      at + 0.006,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.14);
    oscillator.connect(gain).connect(output);
    oscillator.start(at);
    oscillator.stop(at + 0.16);
  });
}

/** Bound to the mounted club; keyboard navigation remains immediate and quiet. */
export function attachClubSounds() {
  const click = (event: MouseEvent) => {
    if (!event.detail || !(event.target instanceof Element)) return;
    const target = event.target.closest("button,a");
    if (!target?.closest(".mc2")) return;
    const text = target.textContent || "";
    cue(
      /Ver reverso|Ver frente/.test(text)
        ? "flip"
        : /Wallet|voucher|Canjear|Confirmar/.test(text)
          ? "wallet"
          : /diseño|Mostrar en caja/i.test(text)
            ? "open"
            : "tap",
    );
  };
  document.addEventListener("click", click);
  return () => document.removeEventListener("click", click);
}
