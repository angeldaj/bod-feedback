"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Check, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { confirmPasswordReset, LoyaltyApiError } from "@/lib/loyalty-api";
import { useMember } from "@/lib/member-session";

export function ResetPasswordForm({ token }: { token: string | null }) {
  const { logout } = useMember();
  const formRef = useRef<HTMLFormElement>(null);
  const pending = useRef(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [visible, setVisible] = useState(false);
  const [errors, setErrors] = useState<{ password?: string; confirmation?: string }>({});
  const [error, setError] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "invalid">("idle");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || pending.current || status === "done" || status === "invalid") return;
    const next = {
      password: password.length < 8 || new TextEncoder().encode(password).length > 72
        ? "Usa entre 8 y 72 caracteres."
        : undefined,
      confirmation: confirmation !== password ? "Las contraseñas no coinciden." : undefined,
    };
    setErrors(next);
    setError("");
    if (next.password || next.confirmation) {
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus());
      return;
    }
    pending.current = true;
    setStatus("submitting");
    try {
      await confirmPasswordReset(token, password);
      // El backend revoca las sesiones al cambiar la contraseña.
      void logout();
      setPassword("");
      setConfirmation("");
      setStatus("done");
      window.history.replaceState(null, "", window.location.pathname);
    } catch (cause) {
      if (cause instanceof LoyaltyApiError && [400, 401, 410].includes(cause.status)) {
        setStatus("invalid");
      } else {
        setStatus("idle");
        setError(cause instanceof LoyaltyApiError && cause.status === 429
          ? "Has hecho varios intentos. Espera unos minutos y vuelve a intentar."
          : "No pudimos cambiar tu contraseña. Revisa tu conexión e inténtalo de nuevo.");
      }
    } finally {
      pending.current = false;
    }
  }

  if (!token || status === "invalid") {
    return (
      <div className="mt-7 grid gap-5">
        <p role="alert" className="club-field-error text-sm">
          {token ? "El enlace de recuperación no es válido o expiró." : "Este enlace está incompleto. Solicita uno nuevo para restablecer tu contraseña."}
        </p>
        <Link href="/login?forgot=1" className="btn3d btn3d--coral w-full">Solicitar otro enlace</Link>
      </div>
    );
  }

  if (status === "done") {
    return (
      <div className="mt-7 grid gap-5" role="status">
        <Check className="size-8 text-coral" aria-hidden="true" />
        <p className="text-body">Tu contraseña se actualizó. Ya puedes iniciar sesión con tu nueva clave.</p>
        <Link href="/login" className="btn3d btn3d--coral w-full">Iniciar sesión</Link>
      </div>
    );
  }

  const submitting = status === "submitting";
  return (
    <form ref={formRef} noValidate onSubmit={submit} className="mt-7 grid gap-5" aria-busy={submitting}>
      <div className="grid gap-2">
        <label htmlFor="reset-password" className="text-sm font-semibold text-cream">Nueva contraseña</label>
        <div className="relative">
          <input id="reset-password" type={visible ? "text" : "password"} autoComplete="new-password" minLength={8} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} disabled={submitting} aria-invalid={Boolean(errors.password)} aria-describedby="reset-password-help reset-password-error" className="mc-field pr-12" />
          <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"} aria-pressed={visible} className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-body">
            {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        <p id="reset-password-help" className="text-sm text-body">Entre 8 y 72 caracteres.</p>
        <p id="reset-password-error" role={errors.password ? "alert" : undefined} className="club-field-error text-sm">{errors.password}</p>
      </div>
      <div className="grid gap-2">
        <label htmlFor="reset-confirmation" className="text-sm font-semibold text-cream">Confirmar contraseña</label>
        <input id="reset-confirmation" type={visible ? "text" : "password"} autoComplete="new-password" maxLength={72} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} disabled={submitting} aria-invalid={Boolean(errors.confirmation)} aria-describedby="reset-confirmation-error" className="mc-field" />
        <p id="reset-confirmation-error" role={errors.confirmation ? "alert" : undefined} className="club-field-error text-sm">{errors.confirmation}</p>
      </div>
      {error && <p role="alert" className="club-submit-error rounded-xl p-3 text-sm">{error}</p>}
      <button type="submit" disabled={submitting} className="btn3d btn3d--coral w-full">
        {submitting && <LoaderCircle className="animate-spin" aria-hidden="true" />}
        {submitting ? "Guardando…" : "Guardar nueva contraseña"}
      </button>
      <Link href="/login" className="text-center text-sm font-medium text-coral hover:underline">Volver a iniciar sesión</Link>
    </form>
  );
}
