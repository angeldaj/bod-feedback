"use client";

import { useState } from "react";
import { BrandTextField } from "@/components/satisfaccion/brand-field";

export const REFERENCE_DIGITS = 6;

export const INCOMPLETE_REFERENCE = `Escribe la referencia del pago: solo números, los últimos ${REFERENCE_DIGITS}.`;

export const isCompleteReference = (value: string) => value.length === REFERENCE_DIGITS;

/**
 * Referencia del pago móvil. El servidor la compara con el final de la del
 * banco: de un número más largo se conservan los últimos 6 dígitos, no los
 * primeros.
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
  return (
    <BrandTextField
      label="Referencia del pago"
      optional={optional}
      inputMode="numeric"
      autoComplete="off"
      value={value}
      onChange={(next) => onChange(next.replace(/\D/g, "").slice(-REFERENCE_DIGITS))}
      onBlur={() => setTouched(true)}
      placeholder="Ej.: 123456"
      hint={`Los últimos ${REFERENCE_DIGITS} dígitos de la referencia.`}
      error={touched && incomplete ? `Faltan dígitos: deben ser ${REFERENCE_DIGITS} y llevas ${value.length}.` : null}
    />
  );
}
