"use client";

import { BrandTextField } from "@/components/satisfaccion/brand-field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cls, selectCls, selectContentProps } from "@/components/pedidos/shared";

const BANKS = [
  "Banco de Venezuela",
  "Banesco",
  "Mercantil",
  "BBVA Provincial",
  "BNC",
  "Bancamiga",
  "Banplus",
  "Banco del Tesoro",
  "Bicentenario",
  "Bancaribe",
  "Exterior",
  "Banco Plaza",
  "Venezolano de Crédito",
  "Fondo Común (BFC)",
  "Banco Activo",
  "Otro",
];

const longDate = new Intl.DateTimeFormat("es-VE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/** `2026-12-24` → «jueves, 24 de diciembre». */
export const formatDeliveryDate = (iso: string) => longDate.format(new Date(`${iso}T00:00:00Z`));

function Picker({
  id,
  label,
  placeholder,
  value,
  options,
  onChange,
  error,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  error?: string | null;
}) {
  return (
    <div className="flex flex-col gap-2">
      <span id={id} className={cls.label}>{label}</span>
      <Select value={value || null} onValueChange={(v) => onChange((v as string | null) ?? "")} items={options}>
        <SelectTrigger aria-labelledby={id} className={selectCls.trigger}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent className={selectCls.content} {...selectContentProps}>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value} className={selectCls.item}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && (
        <p role="alert" className={cls.error}>
          {error}
        </p>
      )}
    </div>
  );
}

export function DeliveryDateField({
  dates,
  value,
  onChange,
  error,
}: {
  dates: string[];
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
}) {
  return (
    <Picker
      id="fecha-entrega"
      label="¿Para qué día lo quieres?"
      placeholder="Elige la fecha"
      value={value}
      options={dates.map((date) => ({ value: date, label: formatDeliveryDate(date) }))}
      onChange={onChange}
      error={error}
    />
  );
}

export function PayerFields({
  bank,
  onBank,
  phone,
  onPhone,
}: {
  bank: string;
  onBank: (value: string) => void;
  phone: string;
  onPhone: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-5">
      <Picker
        id="banco-emisor"
        label="¿Desde qué banco pagaste?"
        placeholder="Elige tu banco"
        value={bank}
        options={BANKS.map((name) => ({ value: name, label: name }))}
        onChange={onBank}
      />
      <BrandTextField
        label="Teléfono del pago (si no es el tuyo)"
        type="tel"
        inputMode="tel"
        value={phone}
        onChange={onPhone}
        placeholder="0414 123 4567"
      />
    </div>
  );
}

/** Solo los dígitos de una cédula: `12.345.678` → `12345678`. */
export const customerIdDigits = (value: string) => value.replace(/\D/g, "").replace(/^0+/, "");

/** `null` si la cédula sirve; si no, el mensaje para el cliente. */
export function customerIdError(number: string): string | null {
  const digits = customerIdDigits(number);
  if (!digits) return "Escribe tu cédula.";
  if (digits.length < 6 || digits.length > 9) return "Revisa tu cédula: debe tener de 6 a 9 números.";
  return null;
}

const ID_TYPES = [
  { value: "V", title: "Venezolano" },
  { value: "E", title: "Extranjero" },
] as const;

/** Cédula en un solo control: V/E segmentado a la izquierda y el número al
 *  lado, con la misma altura que el resto de los campos. */
export function CustomerIdField({
  type,
  onType,
  number,
  onNumber,
  error,
}: {
  type: "V" | "E";
  onType: (value: "V" | "E") => void;
  number: string;
  onNumber: (value: string) => void;
  error?: string | null;
}) {
  return (
    <div role="group" aria-labelledby="cedula-label" className="flex flex-col gap-2">
      <span id="cedula-label" className={cls.label}>
        Cédula
      </span>
      <div className="flex items-start gap-3">
        <div
          role="radiogroup"
          aria-label="Tipo de cédula"
          className="pop-input flex h-14 shrink-0 items-center gap-1 rounded-[16px] p-1"
        >
          {ID_TYPES.map((option) => {
            const selected = type === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={`${option.value} (${option.title})`}
                title={option.title}
                onClick={() => onType(option.value)}
                className={`h-full w-11 rounded-[12px] text-[17px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
                  selected
                    ? "bg-gold text-ink shadow-[0_2px_8px_rgba(0,0,0,0.25)]"
                    : "text-label hover:bg-[rgba(246,238,221,0.08)] hover:text-cream"
                }`}
              >
                {option.value}
              </button>
            );
          })}
        </div>
        <div className="min-w-0 flex-1">
          <BrandTextField
            label="Número de cédula"
            labelHidden
            inputMode="numeric"
            autoComplete="off"
            value={number}
            onChange={onNumber}
            placeholder="12345678"
            maxLength={12}
            error={error ?? undefined}
          />
        </div>
      </div>
    </div>
  );
}
