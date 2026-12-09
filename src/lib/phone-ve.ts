/** Mobile operators accepted by the Venezuelan phone contract. */
export const VE_MOBILE_OPERATORS = ["412", "414", "416", "422", "424", "426"];

/** Keep national digits while accepting pasted local or international numbers. */
export function nationalDigits(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (/^\s*\+58/.test(raw)) digits = digits.slice(2);
  else if (digits.startsWith("0058")) digits = digits.slice(4);
  else if (digits.startsWith("58") && digits.length > 10)
    digits = digits.slice(2);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return digits.slice(0, 10);
}

export function formatNational(digits: string): string {
  const d = digits.slice(0, 10);
  return [d.slice(0, 3), d.slice(3, 6), d.slice(6)].filter(Boolean).join(" ");
}

/** General contact numbers also support landlines, such as a business WhatsApp. */
export function toPhoneE164(digits: string): string | null {
  return /^[1-9]\d{9}$/.test(digits) ? `+58${digits}` : null;
}

/** E.164, or null when a complete Venezuelan mobile number is missing. */
export function toE164(digits: string): string | null {
  if (digits.length !== 10 || !VE_MOBILE_OPERATORS.includes(digits.slice(0, 3)))
    return null;
  return `+58${digits}`;
}
