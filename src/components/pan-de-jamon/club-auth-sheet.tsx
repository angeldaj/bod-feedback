"use client";

import { useState, type ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { BrandTextField } from "@/components/satisfaccion/brand-field";
import { isCedula } from "@/components/auth/login-experience";
import { submitClubRegistration } from "@/components/bodega-club/submit-registration";
import { useMember } from "@/lib/member-session";
import { PasswordChangeRequiredError, type Member } from "@/lib/loyalty-api";
import { nationalDigits, toPhoneE164 } from "@/lib/phone-ve";
import { cls } from "@/components/pedidos/shared";
import { MandatoryPasswordChangeForm } from "@/components/auth/mandatory-password-change-form";

/**
 * Inicio de sesión y registro de Bodega Club dentro de la tienda de pan de
 * jamón (la-bodega-api spec 194, RF-2/RF-3). Es un diálogo sobre la tienda:
 * el carrito y lo ya escrito no se pierden.
 */

export type ClubPrefill = {
  name: string;
  nationality: "V" | "E";
  /** Solo dígitos. */
  cedula: string;
  /** Dígitos nacionales (sin +58 ni cero inicial). */
  phone: string;
};

type Tab = "login" | "register";

const CLUB_PERKS = (
  <>
    Gana <strong className="font-semibold text-gold">premios y otras sorpresas</strong> con cada pedido. Además, tus datos
    se llenan solos y tu pase de retiro queda en tu Wallet.
  </>
);

const ALREADY_EXISTS = /ya existe una cuenta/i;

export function ClubAuthSheet({
  open,
  onClose,
  prefill,
  onAuthenticated,
  title = "Continúa con Bodega Club",
  description = CLUB_PERKS,
}: {
  open: boolean;
  onClose: () => void;
  prefill: ClubPrefill;
  /** Ya hay sesión: el socio recién autenticado. */
  onAuthenticated: (member: Member) => void;
  title?: string;
  description?: ReactNode;
}) {
  const { cancelPasswordChange } = useMember();
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          cancelPasswordChange();
          onClose();
        }
      }}
    >
      <DialogContent
        overlayClassName="bg-[#090604]/70 backdrop-blur-sm"
        className="pedidos-scroll top-auto bottom-0 left-0 flex max-h-[92dvh] w-full max-w-full translate-x-0 translate-y-0 flex-col gap-0 overflow-y-auto rounded-t-[28px] rounded-b-none border border-hair-div bg-[#120e0a] p-0 text-cream ring-0 data-open:slide-in-from-bottom-10 data-open:zoom-in-100 sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-w-[520px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[28px]"
      >
        {/* key: cada apertura arranca limpia con los datos del pedido. */}
        {open && (
          <SheetBody
            key={`${prefill.nationality}${prefill.cedula}`}
            prefill={prefill}
            onAuthenticated={onAuthenticated}
            title={title}
            description={description}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function SheetBody({
  prefill,
  onAuthenticated,
  title,
  description,
}: {
  prefill: ClubPrefill;
  onAuthenticated: (member: Member) => void;
  title: string;
  description: ReactNode;
}) {
  const [tab, setTab] = useState<Tab>("login");
  const [notice, setNotice] = useState<string | null>(null);
  const [loginId, setLoginId] = useState(
    prefill.cedula ? `${prefill.nationality}${prefill.cedula}` : "",
  );

  const switchToLogin = (message: string) => {
    setNotice(message);
    setTab("login");
  };

  return (
    <div className="flex flex-col gap-5 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-7">
      <div className="flex flex-col gap-2 pr-8">
        <span className={cls.eyebrow}>Bodega Club</span>
        <DialogTitle className="text-[26px] font-semibold uppercase leading-none tracking-[0.02em] text-cream">
          {title}
        </DialogTitle>
        <DialogDescription className="text-[16px] leading-snug text-body">
          {description}
        </DialogDescription>
      </div>

      <div
        role="tablist"
        aria-label="Cuenta de Bodega Club"
        className="grid grid-cols-2 gap-1 rounded-full border border-hair-div p-1"
      >
        {(
          [
            ["login", "Ya soy socio"],
            ["register", "Crear cuenta"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => {
              setTab(key);
              setNotice(null);
            }}
            className={`min-h-11 rounded-full px-4 text-[15px] font-semibold transition ${tab === key ? "bg-gold text-[#120e0a]" : "text-label hover:text-cream"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-[16px] border border-hair-div px-4 py-3 text-[15px] leading-snug text-body"
        >
          {notice}
        </p>
      )}

      {tab === "login" ? (
        <LoginForm
          identifier={loginId}
          onIdentifier={setLoginId}
          onAuthenticated={onAuthenticated}
        />
      ) : (
        <RegisterForm
          prefill={prefill}
          onAuthenticated={onAuthenticated}
          onExisting={(message, identifier) => {
            if (identifier) setLoginId(identifier);
            switchToLogin(`${message} Inicia sesión con tu contraseña.`);
          }}
        />
      )}
    </div>
  );
}

function LoginForm({
  identifier,
  onIdentifier,
  onAuthenticated,
}: {
  identifier: string;
  onIdentifier: (value: string) => void;
  onAuthenticated: (member: Member) => void;
}) {
  const { login, passwordChange } = useMember();
  const [recoveryNotice, setRecoveryNotice] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!identifier.trim() || !password) {
      setError("Escribe tu cédula, correo o usuario y tu contraseña.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      onAuthenticated(await login(identifier.trim(), password));
    } catch (e) {
      if (e instanceof PasswordChangeRequiredError) return;
      const status =
        e instanceof Error && "status" in e
          ? (e as { status?: number }).status
          : undefined;
      setError(
        status === 401
          ? "Cédula, correo, usuario o contraseña incorrectos."
          : "No pudimos iniciar sesión. Revisa tu conexión e intenta de nuevo.",
      );
    } finally {
      setBusy(false);
    }
  };

  if (passwordChange) return (
    <section>
      <h3 className="text-xl font-semibold text-cream">Cambia tu contraseña</h3>
      <MandatoryPasswordChangeForm onComplete={() => { setPassword(""); setError(null); setRecoveryNotice("Tu contraseña se actualizó. Inicia sesión con tu nueva clave para seguir con el pedido."); }} onCancel={() => { setPassword(""); setError(null); }} />
    </section>
  );

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <BrandTextField
        label="Cédula, correo o usuario"
        value={identifier}
        onChange={onIdentifier}
        autoComplete="username"
        placeholder="V12345678"
      />
      {recoveryNotice && <p role="status" className="text-sm text-body">{recoveryNotice}</p>}
      <BrandTextField
        label="Contraseña"
        type="password"
        value={password}
        onChange={setPassword}
        autoComplete="current-password"
      />
      {error && (
        <p role="alert" className={cls.error}>
          {error}
        </p>
      )}
      <Button
        type="submit"
        variant="pop"
        size="popLg"
        className="w-full"
        disabled={busy}
      >
        {busy ? "Entrando…" : "Iniciar sesión y seguir"}
      </Button>
    </form>
  );
}

type RegisterErrors = Partial<
  Record<"name" | "cedula" | "whatsapp" | "username" | "password" | "confirmPassword", string>
>;

function RegisterForm({
  prefill,
  onAuthenticated,
  onExisting,
}: {
  prefill: ClubPrefill;
  onAuthenticated: (member: Member) => void;
  /** Cédula o correo ya registrados: se pasa a iniciar sesión (RF-4). */
  onExisting: (message: string, identifier: string | null) => void;
}) {
  const { adoptSession } = useMember();
  const [name, setName] = useState(prefill.name);
  const [nationality, setNationality] = useState<"V" | "E">(
    prefill.nationality,
  );
  const [cedula, setCedula] = useState(prefill.cedula);
  const [phone, setPhone] = useState(nationalDigits(prefill.phone));
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const validate = (): RegisterErrors => {
    const next: RegisterErrors = {};
    if (name.trim().length < 2) next.name = "Escribe tu nombre y apellido.";
    if (!isCedula(`${nationality}${cedula}`))
      next.cedula = "Escribe tu cédula: solo números, 6 a 9 dígitos.";
    if (!/^[a-zA-Z0-9._-]{3,40}$/.test(username.trim()))
      next.username =
        "Usa al menos 3 letras, números, puntos o guiones, sin espacios.";
    if (!toPhoneE164(phone)) next.whatsapp = "Escribe los 10 dígitos de tu teléfono, sin el 0 inicial.";
    if (password.length < 6)
      next.password = "Tu contraseña necesita al menos 6 caracteres.";
    if (confirmPassword !== password)
      next.confirmPassword = "Las contraseñas no coinciden.";
    return next;
  };

  const submit = async () => {
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setBusy(true);
    setError(null);
    try {
      const result = await submitClubRegistration({
        name: name.trim(),
        nationality,
        cedula,
        username: username.trim(),
        whatsapp: phone,
        password,
      });
      adoptSession(result.session);
      onAuthenticated(result.session.member);
    } catch (e) {
      const message = e instanceof Error ? e.message : "";
      const status =
        e instanceof Error && "status" in e
          ? (e as { status?: number }).status
          : undefined;
      if (status === 409 && ALREADY_EXISTS.test(message)) {
        onExisting(
          message,
          /cédula/i.test(message) ? `${nationality}${cedula}` : username.trim(),
        );
      } else if (status === 409) {
        setErrors({ username: message });
      } else {
        setError(
          status && status < 500 && message
            ? message
            : "No pudimos crear tu cuenta. Revisa tu conexión e intenta de nuevo.",
        );
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <BrandTextField
        label="Nombre"
        value={name}
        onChange={setName}
        autoComplete="name"
        placeholder="Nombre y apellido"
        error={errors.name}
      />
      <div className="flex flex-col gap-2">
        <span className={cls.label}>Cédula</span>
        <div className="flex gap-2">
          {(["V", "E"] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              aria-pressed={nationality === kind}
              onClick={() => setNationality(kind)}
              className={`h-14 w-14 shrink-0 rounded-[16px] border text-[17px] font-semibold transition ${nationality === kind ? "border-gold text-gold" : "border-hair-div text-label"}`}
            >
              {kind}
            </button>
          ))}
          <div className="min-w-0 flex-1">
            <BrandTextField
              label="Número de cédula"
              labelHidden
              inputMode="numeric"
              value={cedula}
              onChange={(v) => setCedula(v.replace(/\D/g, "").slice(0, 9))}
              placeholder="12345678"
              error={errors.cedula}
            />
          </div>
        </div>
      </div>
      <BrandTextField
        label="Teléfono"
        prefix="+58"
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        value={phone}
        onChange={(value) => setPhone(nationalDigits(value))}
        placeholder="4121234567"
        hint="Venezuela (+58). Escribe 10 dígitos, sin el 0 inicial."
        error={errors.whatsapp}
      />
      <BrandTextField
        label="Usuario"
        value={username}
        onChange={setUsername}
        autoComplete="username"
        placeholder="mariaperez"
        error={errors.username}
      />
      <BrandTextField
        label="Contraseña"
        type="password"
        value={password}
        onChange={setPassword}
        autoComplete="new-password"
        hint="Al menos 6 caracteres."
        error={errors.password}
      />
      <BrandTextField
        label="Confirmar contraseña"
        type="password"
        value={confirmPassword}
        onChange={setConfirmPassword}
        autoComplete="new-password"
        error={errors.confirmPassword}
      />
      {error && (
        <p role="alert" className={cls.error}>
          {error}
        </p>
      )}
      <Button
        type="submit"
        variant="pop"
        size="popLg"
        className="w-full"
        disabled={busy}
      >
        {busy ? "Creando tu cuenta…" : "Crear cuenta y seguir"}
      </Button>
    </form>
  );
}
