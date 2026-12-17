/** Cuenta regresiva con la hora del servidor: el reloj del teléfono puede estar mal. */

/** Cuánto le lleva el servidor al teléfono, en ms. Se calcula al recibir la respuesta. */
export const clockOffset = (serverTime: string, receivedAt: number) => Date.parse(serverTime) - receivedAt;

export const remainingMs = (expiresAt: string, offsetMs: number, now: number) =>
  Math.max(0, Date.parse(expiresAt) - (now + offsetMs));

/** `14:05`, `1:59:03`. */
export function formatRemaining(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}` : `${minutes}:${seconds}`;
}
