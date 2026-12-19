// Cómo se presenta el texto de cada pan en su tarjeta. Puro, para probarlo.

/** "Pan de Jamón Especial Grande" → kicker "Pan de jamón", título "Especial grande". */
export function splitBreadName(name: string): { kicker: string | null; title: string } {
  const match = name.trim().match(/^pan\s+de\s+jam[oó]n\s+(.+)$/i);
  if (!match) return { kicker: null, title: name.trim() };
  // Abreviaturas del sistema de las cajas: "C/Pistacho", "Trad. Croissant".
  const rest = match[1]
    .toLowerCase()
    .replace(/(^|\s)c\/\s*/g, "$1con ")
    .replace(/(^|\s)trad\.\s*/g, "$1tradicional ");
  // Las letras sueltas ("A", "B") van en mayúscula: son nombres de tamaño.
  // (Sin \b: no reconoce la ñ como letra y "pequeño" terminaría en "pequeñO".)
  const title = rest.replace(/(^|\s)(\p{L})(?=\s|$)/gu, (_, space: string, l: string) => space + l.toUpperCase());
  return { kicker: "Pan de jamón", title: title.charAt(0).toUpperCase() + title.slice(1) };
}

/** Separa el "40 cm · 1,2 kg" del final de la descripción, para mostrarlo aparte. */
export function splitSize(description: string): { text: string; size: string | null } {
  const match = description.match(/\s*(\d+(?:[.,]\d+)?\s*cm\s*·\s*\d+(?:[.,]\d+)?\s*k?g)\.?\s*$/i);
  if (!match || match.index === undefined) return { text: description.trim(), size: null };
  return { text: description.slice(0, match.index).trim(), size: match[1].replace(/\s+/g, " ") };
}

/** "$23,28" → símbolo, parte entera y decimales, para dibujar el precio grande. */
export function splitPrice(formatted: string): { symbol: string; whole: string; cents: string } {
  const match = formatted.match(/^(\D*?)\s*([\d.]+)(,\d+)?$/);
  if (!match) return { symbol: "", whole: formatted, cents: "" };
  return { symbol: match[1], whole: match[2], cents: match[3] ?? "" };
}
