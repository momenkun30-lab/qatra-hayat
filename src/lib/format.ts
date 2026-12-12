const dateFmt = new Intl.DateTimeFormat('ar-SD', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Khartoum' });
const shortFmt = new Intl.DateTimeFormat('ar-SD', { day: 'numeric', month: 'long', timeZone: 'Africa/Khartoum' });

export function formatDate(d: Date | string | null | undefined): string {
  if (!d) return '—';
  return dateFmt.format(new Date(d));
}

export function formatShortDate(d: Date | string | null | undefined): string {
  if (!d) return '—';
  return shortFmt.format(new Date(d));
}

export function toInputDate(d: Date | string | null | undefined): string {
  if (!d) return '';
  return new Date(d).toISOString().slice(0, 10);
}

export function plural(n: number, one: string, two: string, few: string, many: string): string {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
}
