/**
 * المسافات للترتيب حسب القرب. الإحداثيات تُخزَّن مقرّبة لخانتين عشريتين (~1 كم)
 * ولا تُعرض لأحد؛ الباحث يرى المسافة التقريبية فقط.
 */
export type GeoPoint = { lat: number; lng: number };

/** موقع المتبرع يُعتبر حديثاً لمدة 30 يوماً من آخر تحديث */
export const GEO_FRESH_MS = 30 * 24 * 60 * 60 * 1000;

export function roundGeo(p: GeoPoint): GeoPoint {
  return { lat: Math.round(p.lat * 100) / 100, lng: Math.round(p.lng * 100) / 100 };
}

export function validGeo(lat: unknown, lng: unknown): GeoPoint | null {
  const a = Number(lat);
  const b = Number(lng);
  if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a) > 90 || Math.abs(b) > 180) return null;
  return roundGeo({ lat: a, lng: b });
}

/** المسافة بالكيلومتر (Haversine) */
export function distanceKm(a: GeoPoint, b: GeoPoint): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** «على بعد نحو 12 كم» — مقرّبة حتى لا تكشف موقعاً دقيقاً */
export function distanceLabel(km: number): string {
  if (km < 2) return 'قريب جداً منك (أقل من 2 كم)';
  if (km < 20) return `على بعد نحو ${Math.round(km)} كم`;
  return `على بعد نحو ${Math.round(km / 5) * 5} كم`;
}
