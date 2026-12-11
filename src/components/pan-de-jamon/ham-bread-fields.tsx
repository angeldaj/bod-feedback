"use client";

import { BrandTextField } from "@/components/satisfaccion/brand-field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cls } from "@/components/pedidos/shared";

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

const selectTrigger =
  "pop-input h-auto w-full rounded-[16px] border-0 px-4 py-[13px] text-[17px] text-cream data-placeholder:text-placeholder dark:bg-transparent";
const selectContent = "pedidos-scroll rounded-[16px] border border-hair-div bg-[#16110c] p-1 text-cream";
const selectItem = "rounded-[12px] py-2.5 pl-3 text-[16px] focus:bg-[rgba(217,169,74,0.16)] focus:text-cream";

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
        <SelectTrigger aria-labelledby={id} className={selectTrigger}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent className={selectContent}>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value} className={selectItem}>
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
