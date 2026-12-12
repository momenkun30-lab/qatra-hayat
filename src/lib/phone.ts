const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';
const EASTERN_ARABIC = '۰۱۲۳۴۵۶۷۸۹';

export function toLatinDigits(input: string): string {
  return input.replace(/[٠-٩۰-۹]/g, (ch) => {
    const a = ARABIC_INDIC.indexOf(ch);
    return String(a >= 0 ? a : EASTERN_ARABIC.indexOf(ch));
  });
}

/**
 * يوحّد أرقام الجوال السودانية إلى الصيغة الدولية +249XXXXXXXXX.
 * يقبل: 0912345678 / 912345678 / 249912345678 / +249912345678 / 00249912345678 والأرقام العربية.
 */
export function normalizeSudanPhone(input: string): string | null {
  const cleaned = toLatinDigits(input).replace(/[\s\-().]/g, '');
  const match =
    cleaned.match(/^\+249(\d{9})$/) ??
    cleaned.match(/^00249(\d{9})$/) ??
    cleaned.match(/^249(\d{9})$/) ??
    cleaned.match(/^0(\d{9})$/) ??
    cleaned.match(/^(\d{9})$/);
  if (!match) return null;
  const local = match[1];
  if (!/^[19]/.test(local)) return null;
  return `+249${local}`;
}

/** +249912345678 → ‎+249 91 234 5678 */
export function formatPhone(e164: string): string {
  const m = e164.match(/^\+249(\d{2})(\d{3})(\d{4})$/);
  return m ? `+249 ${m[1]} ${m[2]} ${m[3]}` : e164;
}

export function telLink(e164: string): string {
  return `tel:${e164}`;
}

export function whatsappLink(e164: string, message: string): string {
  return `https://wa.me/${e164.replace('+', '')}?text=${encodeURIComponent(message)}`;
}

/** «محمد أحمد علي» → «محمد أ.» */
export function publicDisplayName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'متبرع';
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[1].charAt(0)}.`;
}
