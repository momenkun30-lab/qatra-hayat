/**
 * تحديث موقع المتبرع تلقائياً — بموافقته فقط.
 * العلامة في هذا الجهاز تعني «وافق المتبرع»، ولا يُطلب الإذن من المتصفح إلا عند الموافقة.
 * يُرسل موقع تقريبي (~1 كم) مرة كل 3 ساعات على الأكثر.
 */
const FLAG = 'qh_loc_sync';
const LAST = 'qh_loc_last';
const EVERY_MS = 3 * 60 * 60 * 1000;

function store(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function setLocationSync(on: boolean) {
  const s = store();
  if (!s) return;
  if (on) s.setItem(FLAG, '1');
  else {
    s.removeItem(FLAG);
    s.removeItem(LAST);
  }
}

export function locationSyncOn(): boolean {
  return store()?.getItem(FLAG) === '1';
}

function position(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: false, timeout: 20000, maximumAge: 30 * 60 * 1000 }),
  );
}

/** يرسل الموقع الآن. يعيد true عند النجاح. */
export async function pushLocation(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return false;
  try {
    const p = await position();
    const res = await fetch('/api/donor/location', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lat: Math.round(p.coords.latitude * 100) / 100, lng: Math.round(p.coords.longitude * 100) / 100 }),
    });
    // لا حساب / لا ملف / الموافقة مسحوبة: نوقف المزامنة في هذا الجهاز
    if (res.status === 401 || res.status === 403 || res.status === 404) {
      setLocationSync(false);
      return false;
    }
    if (res.ok) store()?.setItem(LAST, String(Date.now()));
    return res.ok;
  } catch {
    return false;
  }
}

/** مزامنة صامتة عند فتح الموقع: فقط إن وافق المتبرع، والإذن ممنوح مسبقاً، ومرّت 3 ساعات */
export async function maybeSyncLocation() {
  if (!locationSyncOn()) return;
  const last = Number(store()?.getItem(LAST) ?? 0);
  if (Date.now() - last < EVERY_MS) return;
  try {
    const perm = await navigator.permissions?.query({ name: 'geolocation' as PermissionName });
    if (perm && perm.state !== 'granted') return;
  } catch {
    return;
  }
  await pushLocation();
}
