/**
 * Telephone numbers as people write them (« 06 12 34 56 78 », « +32 470 12 34 56 »), turned into what
 * a WhatsApp link wants: the international number, digits only. A French number needs no prefix. Pure.
 */
export function whatsappNumber(raw: string): string | null {
  const text = raw.trim();
  if (!text || !/^\+?[\d\s.\-()/]+$/.test(text)) return null;
  // « +33 (0)6… » : the bracketed zero is not dialled from abroad.
  let digits = text.replace(/\(0\)/, "").replace(/\D/g, "");
  if (text.startsWith("+")) return digits.length >= 8 && digits.length <= 15 ? digits : null;
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.length === 10 && digits.startsWith("0")) return `33${digits.slice(1)}`;
  // A spreadsheet drops the leading zero of a mobile.
  else if (digits.length === 9 && /^[67]/.test(digits)) return `33${digits}`;
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}

/** The link that opens WhatsApp with the message written; without a number, one picks who gets it. */
export const whatsappLink = (phone: string | null, message: string) => `https://wa.me/${(phone && whatsappNumber(phone)) || ""}?text=${encodeURIComponent(message)}`;
