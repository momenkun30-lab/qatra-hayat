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

