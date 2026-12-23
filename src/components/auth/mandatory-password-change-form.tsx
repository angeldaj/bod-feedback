"use client";

import { useRef, useState, type FormEvent } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { LoyaltyApiError } from "@/lib/loyalty-api";
import { useMember } from "@/lib/member-session";

export function MandatoryPasswordChangeForm({ onComplete, onCancel }: { onComplete: () => void; onCancel?: () => void }) {
  const { passwordChange, completePasswordChange, cancelPasswordChange } = useMember();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [expired, setExpired] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || expired) return;
    if (!passwordChange || Date.parse(passwordChange.expiresAt) <= Date.now()) {
      setExpired(true);
      setError("El acceso de recuperación venció. Vuelve a iniciar sesión o solicita otro restablecimiento en La Bodega.");
      return;
    }
    if (password.length < 6 || new TextEncoder().encode(password).length > 72) {
      setError("Usa al menos 6 caracteres y un máximo de 72 bytes.");
      inputRef.current?.focus();
      return;
    }
    if (password !== confirmation) { setError("Las contraseñas no coinciden."); return; }
    setError("");
    pending.current = true;
    setBusy(true);
    try {
      await completePasswordChange(password);
      setPassword("");
      setConfirmation("");
      onComplete();
    } catch (cause) {
      if (cause instanceof LoyaltyApiError && (cause.status === 401 || cause.status === 410)) setExpired(true);
      setError(cause instanceof LoyaltyApiError ? cause.message : "No pudimos guardar tu contraseña. Revisa tu conexión e intenta de nuevo.");
    } finally { pending.current = false; setBusy(false); }
  }

  return (
    <form onSubmit={submit} noValidate className="mt-6 grid gap-4" aria-busy={busy}>
      <p className="text-sm leading-relaxed text-body">Por seguridad, cambia la contraseña de recuperación por una clave personal para continuar.</p>
      <div className="grid gap-2">
        <label htmlFor="mandatory-password" className="text-sm font-semibold text-cream">Nueva contraseña</label>
        <div className="relative">
          <input ref={inputRef} id="mandatory-password" autoComplete="new-password" type={visible ? "text" : "password"} value={password} onChange={event => setPassword(event.target.value)} disabled={busy || expired} minLength={6} maxLength={72} className="mc-field pr-12" aria-invalid={Boolean(error)} aria-describedby={error ? "mandatory-password-hint mandatory-error" : "mandatory-password-hint"} />
          <button type="button" aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"} aria-pressed={visible} onClick={() => setVisible(!visible)} className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center text-body">
            {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        <p id="mandatory-password-hint" className="text-sm text-body">Al menos 6 caracteres. Usa una clave distinta a la de recuperación.</p>
      </div>
      <div className="grid gap-2">
        <label htmlFor="mandatory-confirmation" className="text-sm font-semibold text-cream">Confirmar contraseña</label>
        <input id="mandatory-confirmation" autoComplete="new-password" type={visible ? "text" : "password"} value={confirmation} onChange={event => setConfirmation(event.target.value)} disabled={busy || expired} maxLength={72} className="mc-field" aria-invalid={Boolean(error)} aria-describedby={error ? "mandatory-error" : undefined} />
      </div>
      {error && <p id="mandatory-error" role="alert" className="club-field-error text-sm">{error}</p>}
      <button type="submit" disabled={busy || expired} className="btn3d btn3d--coral w-full">
        {busy && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
        {busy ? "Guardando…" : "Guardar nueva contraseña"}
      </button>
      <button type="button" disabled={busy} onClick={() => { cancelPasswordChange(); onCancel?.(); }} className="text-center text-sm font-medium text-coral hover:underline">Volver a iniciar sesión</button>
    </form>
  );
}
