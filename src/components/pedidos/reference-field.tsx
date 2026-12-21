"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { BrandTextField } from "@/components/satisfaccion/brand-field";

export const REFERENCE_DIGITS = 6;

export const INCOMPLETE_REFERENCE = `Escribe la referencia del pago: solo números, los últimos ${REFERENCE_DIGITS}.`;

export const isCompleteReference = (value: string) => value.length === REFERENCE_DIGITS;

/**
 * Referencia del pago móvil. Con 6 dígitos no entra ninguno más. El servidor la
 * compara con el final de la del banco: si se pega completa, quedan los últimos 6.
 */
export function ReferenceField({
  value,
  onChange,
  optional,
}: {
  value: string;
  onChange: (value: string) => void;
  optional?: boolean;
}) {
  const [touched, setTouched] = useState(false);
  const incomplete = value.length > 0 && !isCompleteReference(value);
  const change = (next: string) => {
    const digits = next.replace(/\D/g, "");
    if (digits.length <= REFERENCE_DIGITS) onChange(digits);
    // Más de un dígito de golpe es un pegado; uno solo, una tecla de más.
    else if (digits.length - value.length > 1) onChange(digits.slice(-REFERENCE_DIGITS));
  };
  return (
    <BrandTextField
      label="Referencia del pago"
      optional={optional}
      inputMode="numeric"
      autoComplete="off"
      value={value}
      onChange={change}
      onBlur={() => setTouched(true)}
      placeholder={`Últimos ${REFERENCE_DIGITS} dígitos`}
      hint={
        <span className="flex items-start gap-2 text-[17px] font-bold leading-snug text-coral">
          <AlertTriangle size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            Escribe solo los <span className="uppercase underline underline-offset-4">últimos {REFERENCE_DIGITS} dígitos</span> de la referencia
          </span>
        </span>
      }
      error={touched && incomplete ? `Faltan dígitos: deben ser los últimos ${REFERENCE_DIGITS} y llevas ${value.length}.` : null}
    />
  );
}
