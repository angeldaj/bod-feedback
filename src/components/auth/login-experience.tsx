"use client";

import { FormEvent, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  Eye,
  EyeOff,
  IdCard,
  LoaderCircle,
  Lock,
  Moon,
  Sparkles,
  Sun,
  UserRound,
} from "lucide-react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from "motion/react";
import { Photo } from "@/components/landing/photo";
import { useClubTheme } from "@/components/mi-club/use-club-theme";
import { useMember } from "@/lib/member-session";
import { PasswordChangeRequiredError, simplePasswordReset } from "@/lib/loyalty-api";
import { ResetPasswordForm } from "./reset-password-form";
import { MandatoryPasswordChangeForm } from "./mandatory-password-change-form";

const EASE = [0.22, 1, 0.36, 1] as const;

const BULLETS = [
  "Tus puntos y recompensas, siempre a la mano",
  "Descuentos oficiales y puntos dobles solo para socios",
  "Tu clásico, tu historial y tu tarjeta digital",
] as const;

export function isCedula(value: string) {
  // Venezuelan ID: optional V/E prefix, then 6–9 digits (dots/dashes ignored).
  const normalized = value.trim().replace(/[.\s-]/g, "").toUpperCase();
  return /^[VE]?\d{6,9}$/.test(normalized);
}

/** Login acepta cédula, correo o nombre de usuario (≥3 caracteres). */
function isIdentifier(value: string) {
  const v = value.trim();
  if (v.length < 3) return false;
  return isCedula(v) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || /^[a-zA-Z0-9._-]+$/.test(v);
}

function LoginAside() {
  const reduce = useReducedMotion();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const tx = useSpring(useTransform(px, [0, 1], [-14, 14]), { stiffness: 120, damping: 20 });
  const ty = useSpring(useTransform(py, [0, 1], [-10, 10]), { stiffness: 120, damping: 20 });
  const ticketX = useSpring(useTransform(px, [0, 1], [10, -10]), { stiffness: 120, damping: 20 });
  const ticketY = useSpring(useTransform(py, [0, 1], [8, -8]), { stiffness: 120, damping: 20 });

  function handleMove(event: React.PointerEvent<HTMLDivElement>) {
    if (reduce) return;
    const rect = event.currentTarget.getBoundingClientRect();
    px.set((event.clientX - rect.left) / rect.width);
    py.set((event.clientY - rect.top) / rect.height);
  }
  function handleLeave() {
    px.set(0.5);
    py.set(0.5);
  }

  return (
    <div
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className="login-aside relative hidden min-h-[38rem] lg:flex"
    >
      <motion.div className="absolute -inset-8" style={reduce ? undefined : { x: tx, y: ty }}>
        <Photo
          id="1554118811-1e0d58224f24"
          alt="Mesa de La Bodega con café, pan y desayuno"
          w={900}
          h={1100}
          priority
          sizes="(max-width: 1023px) 0px, 42vw"
        />
      </motion.div>
      <div className="login-aside-scrim absolute inset-0" aria-hidden="true" />

      <div className="relative z-[1] flex w-full flex-col justify-between p-8 lg:p-10">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-xl bg-[#1a120b]">
            <Image src="/logo-bodega.png" alt="" width={28} height={28} className="size-7 object-contain" />
          </span>
          <span className="text-lg font-bold uppercase tracking-[0.06em] text-[#fff6ec]">Bodega Club</span>
        </div>

        <motion.div
          style={reduce ? undefined : { x: ticketX, y: ticketY }}
          className="club-member-ticket max-w-[16rem] rounded-2xl p-5"
        >
          <div className="flex items-center justify-between gap-3">
            <Image src="/logo-bodega.png" alt="" width={34} height={34} className="size-8 object-contain" />
            <Sparkles className="size-5 text-gold" aria-hidden="true" />
          </div>
          <p className="mt-8 text-2xl font-semibold uppercase leading-none tracking-[0.02em] text-[#fff6ec]">
            Bodega Club
          </p>
          <div className="mt-3 flex items-end justify-between gap-2">
            <p className="text-sm text-[rgba(255,246,236,0.76)]">Miembro de la casa</p>
            <p className="font-serif text-2xl leading-none text-gold">
              340
              <span className="ml-1 font-sans text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-[rgba(255,246,236,0.6)]">
                pts
              </span>
            </p>
          </div>
        </motion.div>

        <div className="relative z-[1] text-[#fff6ec]">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-[#ffd38a]">
            Área de socios
          </p>
          <h2 className="text-[clamp(2.25rem,3.2vw,3.25rem)] font-semibold uppercase leading-[0.9] tracking-[-0.02em] text-balance">
            Bienvenido de vuelta.
          </h2>
          <ul className="mt-5 grid gap-2.5">
            {BULLETS.map((bullet) => (
              <li key={bullet} className="flex items-start gap-2.5 text-[15px] leading-snug text-[rgba(255,246,236,0.9)]">
                <Check className="mt-0.5 size-4 shrink-0 text-[#ffd38a]" aria-hidden="true" />
                {bullet}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function LoginExperience({ resetToken, initialForgotOpen = false }: { resetToken?: string | null; initialForgotOpen?: boolean }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const { theme, toggleTheme } = useClubTheme();
  const { login, passwordChange } = useMember();
  const [recoveryNotice, setRecoveryNotice] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ identifier?: string; password?: string }>({});
  const [status, setStatus] = useState<"idle" | "submitting">("idle");
  const [serverError, setServerError] = useState("");

  const [forgotOpen, setForgotOpen] = useState(initialForgotOpen);
  const [forgotIdentifier, setForgotIdentifier] = useState("");
  const [forgotCedulaLast4, setForgotCedulaLast4] = useState("");
  const [forgotPassword, setForgotPassword] = useState("");
  const [forgotConfirm, setForgotConfirm] = useState("");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotError, setForgotError] = useState("");
  const [forgotStatus, setForgotStatus] = useState<"idle" | "submitting">("idle");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: { identifier?: string; password?: string } = {};
    if (!isIdentifier(identifier)) next.identifier = "Escribe tu cédula, correo o nombre de usuario.";
    if (password.trim().length < 4) next.password = "Tu contraseña necesita al menos 4 caracteres.";
    setErrors(next);
    setServerError("");
    setRecoveryNotice("");
    if (Object.keys(next).length) {
      requestAnimationFrame(() =>
        formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus(),
      );
      return;
    }
    setStatus("submitting");
    try {
      await login(identifier.trim(), password);
      router.push(returnToPath());
    } catch (error) {
      setStatus("idle");
      if (error instanceof PasswordChangeRequiredError) return;
      setServerError(
        error instanceof Error
          ? error.message
          : "No pudimos iniciar sesión. Revisa tus datos e inténtalo de nuevo.",
      );
    }
  }

  function returnToPath(): string {
    if (typeof window === "undefined") return "/mi-club";
    const returnTo = new URLSearchParams(window.location.search).get("returnTo");
    return returnTo && returnTo.startsWith("/") ? returnTo : "/mi-club";
  }

  async function submitForgotPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (forgotStatus === "submitting") return;
    const id = forgotIdentifier.trim();
    const last4 = forgotCedulaLast4.replace(/\D/g, "");
    if (id.length < 3) {
      setForgotError("Escribe tu usuario, correo o teléfono.");
      return;
    }
    if (!/^\d{4}$/.test(last4)) {
      setForgotError("Escribe los últimos 4 dígitos de tu cédula.");
      return;
    }
    if (forgotPassword.length < 6 || new TextEncoder().encode(forgotPassword).length > 72) {
      setForgotError("Usa entre 6 y 72 caracteres para tu nueva contraseña.");
      return;
    }
    if (forgotConfirm !== forgotPassword) {
      setForgotError("Las contraseñas no coinciden.");
      return;
    }
    setForgotError("");
    setForgotStatus("submitting");
    try {
      await simplePasswordReset({
        identifier: id,
        cedulaLast4: last4,
        password: forgotPassword,
      });
      if (!identifier.trim()) setIdentifier(id);
      setForgotOpen(false);
      setForgotStatus("idle");
      setForgotIdentifier("");
      setForgotCedulaLast4("");
      setForgotPassword("");
      setForgotConfirm("");
      setPassword("");
      setServerError("");
      setRecoveryNotice("Tu contraseña se actualizó. Inicia sesión con tu nueva clave.");
    } catch (error) {
      setForgotStatus("idle");
      setForgotError(
        error instanceof Error
          ? error.message
          : "No pudimos cambiar tu contraseña. Revisa tus datos e inténtalo de nuevo.",
      );
    }
  }

  const submitting = status === "submitting";

  return (
    <div className={`${theme === "day" ? "day " : ""}mc-page relative min-h-dvh overflow-x-hidden`}>
      <div className="mc-page-background" aria-hidden="true" />
      <div className="relative z-[1] mx-auto flex min-h-dvh max-w-6xl flex-col px-4 py-5 sm:px-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-hair-div px-3.5 py-2 text-sm font-medium text-body transition-colors hover:border-coral hover:text-cream"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Inicio
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "day" ? "Cambiar a modo oscuro" : "Cambiar a modo claro"}
            className="mc-icon-button"
          >
            <motion.span
              key={theme}
              initial={reduce ? false : { opacity: 0, rotate: -60, scale: 0.75 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              transition={{ duration: 0.28, ease: EASE }}
              className="inline-flex"
            >
              {theme === "day" ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
            </motion.span>
          </button>
        </div>

        <div className="grid flex-1 items-center gap-8 py-8 lg:grid-cols-[0.92fr_1.08fr] lg:gap-12">
          <LoginAside />

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE }}
            className="login-card mx-auto w-full max-w-[27rem] p-6 sm:p-9"
          >
            <p className="mc-eyebrow mb-2">Bodega Club</p>
            <h1 className="text-[clamp(2rem,5vw,3rem)] font-semibold uppercase leading-[0.92] tracking-[-0.02em] text-cream text-balance">
              {passwordChange ? "Cambia tu contraseña." : resetToken !== undefined ? "Crea tu nueva clave." : forgotOpen ? "Recupera tu clave." : "Inicia sesión."}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-body">
              {passwordChange ? "Tu acceso está listo para elegir una clave personal."
                : resetToken !== undefined
                ? "Elige una contraseña nueva para volver a entrar a Bodega Club."
                : forgotOpen
                ? "Escribe tu usuario, correo o teléfono y los últimos 4 dígitos de tu cédula para elegir una contraseña nueva."
                : "Entra con tu cédula, correo o usuario para ver tus puntos, recompensas y actividad."}
            </p>

            {passwordChange ? <MandatoryPasswordChangeForm onComplete={() => {
              setPassword(""); setStatus("idle"); setServerError(""); setForgotOpen(false);
              setRecoveryNotice("Tu contraseña se actualizó. Inicia sesión con tu nueva clave.");
            }} onCancel={() => { setPassword(""); setServerError(""); setStatus("idle"); }} /> : resetToken !== undefined ? <ResetPasswordForm token={resetToken} /> : forgotOpen ? (
              <form noValidate onSubmit={submitForgotPassword} className="mt-7 grid gap-4">
                <div className="grid gap-2">
                  <label htmlFor="forgot-identifier" className="text-sm font-semibold text-cream">
                    Usuario, correo o teléfono
                  </label>
                  <div className="relative">
                    <UserRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-ink" aria-hidden="true" />
                    <input
                      id="forgot-identifier"
                      type="text"
                      autoComplete="username"
                      value={forgotIdentifier}
                      onChange={(event) => setForgotIdentifier(event.target.value)}
                      className="mc-field pl-10"
                      placeholder="mariaperez o 04121234567"
                      disabled={forgotStatus === "submitting"}
                    />
                  </div>
                </div>

                <div className="grid gap-2">
                  <label htmlFor="forgot-cedula-last4" className="text-sm font-semibold text-cream">
                    Últimos 4 dígitos de tu cédula
                  </label>
                  <div className="relative">
                    <IdCard className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-ink" aria-hidden="true" />
                    <input
                      id="forgot-cedula-last4"
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={forgotCedulaLast4}
                      onChange={(event) => setForgotCedulaLast4(event.target.value.replace(/\D/g, "").slice(0, 4))}
                      className="mc-field pl-10 tracking-[0.2em]"
                      placeholder="1234"
                      disabled={forgotStatus === "submitting"}
                    />
                  </div>
                </div>

                <div className="grid gap-2">
                  <label htmlFor="forgot-new-password" className="text-sm font-semibold text-cream">
                    Nueva contraseña
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-ink" aria-hidden="true" />
                    <input
                      id="forgot-new-password"
                      type={showForgotPassword ? "text" : "password"}
                      autoComplete="new-password"
                      minLength={6}
                      maxLength={72}
                      value={forgotPassword}
                      onChange={(event) => setForgotPassword(event.target.value)}
                      className="mc-field pl-10 pr-12"
                      placeholder="Al menos 6 caracteres"
                      disabled={forgotStatus === "submitting"}
                    />
                    <button
                      type="button"
                      onClick={() => setShowForgotPassword((value) => !value)}
                      aria-label={showForgotPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                      className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-ink transition-colors hover:text-cream"
                    >
                      {showForgotPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                    </button>
                  </div>
                </div>

                <div className="grid gap-2">
                  <label htmlFor="forgot-confirm-password" className="text-sm font-semibold text-cream">
                    Confirmar contraseña
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-ink" aria-hidden="true" />
                    <input
                      id="forgot-confirm-password"
                      type={showForgotPassword ? "text" : "password"}
                      autoComplete="new-password"
                      maxLength={72}
                      value={forgotConfirm}
                      onChange={(event) => setForgotConfirm(event.target.value)}
                      className="mc-field pl-10"
                      placeholder="Repite tu nueva contraseña"
                      disabled={forgotStatus === "submitting"}
                    />
                  </div>
                </div>

                {forgotError ? (
                  <p className="club-field-error flex items-center gap-1.5 text-sm" role="alert">
                    <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
                    {forgotError}
                  </p>
                ) : null}

                <button type="submit" disabled={forgotStatus === "submitting"} className="btn3d btn3d--coral mt-1 w-full text-base">
                  {forgotStatus === "submitting" ? (
                    <>
                      <LoaderCircle className="animate-spin" aria-hidden="true" />
                      Guardando
                    </>
                  ) : (
                    "Cambiar contraseña"
                  )}
                </button>
                <button
                  type="button"
                  disabled={forgotStatus === "submitting"}
                  onClick={() => setForgotOpen(false)}
                  className="text-center text-sm font-medium text-coral hover:underline"
                >
                  Volver a iniciar sesión
                </button>
              </form>
            ) : (
              <>
                <form ref={formRef} noValidate onSubmit={submit} className="mt-7 grid gap-5">
                  {recoveryNotice && <p role="status" className="text-sm text-body">{recoveryNotice}</p>}
                  <div className="grid gap-2">
                    <label htmlFor="login-identifier" className="text-sm font-semibold text-cream">
                      Cédula, correo o usuario
                    </label>
                    <div className="relative">
                      <UserRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-ink" aria-hidden="true" />
                      <input
                        id="login-identifier"
                        type="text"
                        autoComplete="username"
                        value={identifier}
                        onChange={(event) => setIdentifier(event.target.value)}
                        onBlur={() =>
                          setErrors((c) => ({ ...c, identifier: identifier && !isIdentifier(identifier) ? "Escribe tu cédula, correo o nombre de usuario." : undefined }))
                        }
                        aria-invalid={Boolean(errors.identifier)}
                        aria-describedby={errors.identifier ? "login-identifier-error" : undefined}
                        className="mc-field pl-10"
                        placeholder="V-12.345.678, tu@correo.com o tu.usuario"
                        disabled={submitting}
                      />
                    </div>
                    {errors.identifier ? (
                      <p id="login-identifier-error" className="club-field-error flex items-center gap-1.5 text-sm" role="alert">
                        <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
                        {errors.identifier}
                      </p>
                    ) : null}
                  </div>

                  <div className="grid gap-2">
                    <div className="flex items-center justify-between">
                      <label htmlFor="login-password" className="text-sm font-semibold text-cream">
                        Contraseña
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setForgotOpen(true);
                          setForgotError("");
                        }}
                        className="text-sm font-medium text-coral hover:underline"
                      >
                        ¿La olvidaste?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-ink" aria-hidden="true" />
                      <input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        aria-invalid={Boolean(errors.password)}
                        aria-describedby={errors.password ? "login-password-error" : undefined}
                        className="mc-field px-10"
                        placeholder="••••••••"
                        disabled={submitting}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                        className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-ink transition-colors hover:text-cream"
                      >
                        {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                      </button>
                    </div>
                    {errors.password ? (
                      <p id="login-password-error" className="club-field-error flex items-center gap-1.5 text-sm" role="alert">
                        <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
                        {errors.password}
                      </p>
                    ) : null}
                  </div>

                  {serverError ? (
                    <div className="club-submit-error flex items-start gap-2 rounded-xl p-3 text-sm" role="alert">
                      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      <span>{serverError}</span>
                    </div>
                  ) : null}

                  <button type="submit" disabled={submitting} className="btn3d btn3d--coral mt-1 w-full text-base">
                    {submitting ? (
                      <>
                        <LoaderCircle className="animate-spin" aria-hidden="true" />
                        Entrando
                      </>
                    ) : (
                      <>
                        Entrar
                        <ArrowRight aria-hidden="true" />
                      </>
                    )}
                  </button>
                </form>

                <p className="mt-6 text-center text-sm text-body">
                  ¿Aún no eres socio?{" "}
                  <Link href="/bodega-club" className="font-semibold text-coral hover:underline">
                    Únete gratis
                  </Link>
                </p>
              </>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
