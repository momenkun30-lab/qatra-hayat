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


/** «منذ ٥ دقائق» بصيغة مختصرة وبأرقام لاتينية */
export function timeAgo(d: Date | string | null | undefined, now: Date = new Date()): string {
  if (!d) return '';
  const mins = Math.max(0, Math.round((now.getTime() - new Date(d).getTime()) / 60000));
  if (mins < 1) return 'الآن';
  if (mins < 60) return `منذ ${mins} دقيقة`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `منذ ${hours} ساعة`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'منذ يوم' : `منذ ${days} أيام`;
}

/** عدد وحدات الدم بصيغة عربية سليمة: وحدة واحدة · وحدتان · 3 وحدات */
export function unitsLabel(n: number): string {
  if (n === 1) return 'وحدة واحدة';
  if (n === 2) return 'وحدتان';
  return `${n} وحدات`;
}
