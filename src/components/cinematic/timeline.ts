/**
 * الخط الزمني للافتتاحية (بالثواني). قصة واحدة متصلة لخلية واحدة:
 * جزيئات ← غشاء ← هيكل بروتيني ← هيموغلوبين ← خلية مكتملة ← انطلاق ← الشريان ← اقتراب ← الموقع
 */
export const T = {
  fadeIn: [0, 0.9],
  gather: [1.4, 4.6],
  membrane: [3.2, 4.8],
  spectrin: [4.4, 6.4],
  hemoglobin: [6.0, 8.2],
  opaque: [7.2, 8.8],
  moleculesOut: [7.8, 8.8],
  spectrinOut: [8.4, 9.2],
  flash: 9.3,
  launch: 10.0,
  vessel: [9.6, 11.0],
  journeyWide: [13.95, 14.85],
  dolly: [14.85, 15.55],
  push: [15.55, 16.1],
  red: [15.78, 16.1],
  end: 16.1,
} as const;

export type Caption = { from: number; to: number; ar: string; en: string };

export const CAPTIONS: Caption[] = [
  { from: 0.7, to: 3.1, ar: 'جزيئات الفوسفوليبيد', en: 'Phospholipid molecules' },
  { from: 3.1, to: 4.8, ar: 'الغشاء الخلوي — طبقة دهنية ثنائية', en: 'Cell membrane · lipid bilayer' },
  { from: 4.8, to: 6.4, ar: 'الهيكل البروتيني: سبكترين وأكتين', en: 'Spectrin–actin skeleton' },
  { from: 6.4, to: 8.6, ar: 'السيتوبلازم والهيموغلوبين — 4 مجموعات هيم تحمل الحديد', en: 'Hemoglobin · iron-bearing heme groups' },
  { from: 8.6, to: 10.3, ar: 'خلية دم حمراء ناضجة — بلا نواة', en: 'Mature red blood cell · no nucleus' },
  { from: 10.7, to: 12.6, ar: 'داخل الشريان', en: 'Inside the artery' },
];

/** ظهور عبارة FROM SD GENESIS أثناء الرحلة */
export const CREDIT = { from: 12.4, to: 15.0 };

/* ── Speed Ramping: الزمن الحقيقي ← الزمن القصصي ──────────
 * إبطاء (Slow-motion) لحظة اكتمال الخلية، وتسريع خلال انتقالات السوط، وإبطاء خفيف أثناء الـ Dolly Zoom.
 */
const bump = (x: number, a: number, b: number) => (x <= a || x >= b ? 0 : Math.sin((Math.PI * (x - a)) / (b - a)) ** 2);

export function speedAt(story: number): number {
  return (
    1 -
    0.62 * bump(story, 8.9, 9.7) +
    0.6 * bump(story, 3.35, 3.75) +
    0.6 * bump(story, 11.05, 11.45) +
    0.6 * bump(story, 13.75, 14.15) +
    0.45 * bump(story, 6.25, 6.65) -
    0.3 * bump(story, 14.85, 15.55) +
    0.45 * bump(story, 15.55, 16.1)
  );
}

const STEP = 0.002;
const WALL: number[] = [0];
for (let s = STEP; s <= T.end + 1e-9; s += STEP) WALL.push(WALL[WALL.length - 1] + STEP / speedAt(s - STEP / 2));

/** مدة الافتتاحية بالثواني الحقيقية */
export const WALL_END = WALL[WALL.length - 1];

/** متى (بالزمن الحقيقي) تقع لحظة قصصية معيّنة */
export function wallAt(story: number): number {
  const x = Math.max(0, Math.min(story, T.end)) / STEP;
  const i = Math.floor(x);
  const f = x - i;
  return WALL[Math.min(i, WALL.length - 1)] * (1 - f) + WALL[Math.min(i + 1, WALL.length - 1)] * f;
}

/** أين نحن في القصة بعد مرور زمن حقيقي معيّن */
export function storyAt(wall: number): number {
  if (wall <= 0) return 0;
  if (wall >= WALL_END) return T.end + (wall - WALL_END);
  let lo = 0, hi = WALL.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (WALL[mid] < wall) lo = mid; else hi = mid;
  }
  const f = (wall - WALL[lo]) / (WALL[hi] - WALL[lo] || 1);
  return (lo + f) * STEP;
}

/** أحداث الكاميرا التي تتفاعل معها الموسيقى والمؤثرات (زمن قصصي) */
export const CAMERA_EVENTS = {
  whips: [{ t: 3.55, dir: 1 }, { t: 11.25, dir: -1 }, { t: 13.95, dir: 1 }],
  cut: 4.95,
  ramp: 6.45,
  slowmo: [8.9, 9.7] as const,
  orbits: [2.4, 8.4, 12.3],
  passes: [13.25, 13.55, 13.8],
  riser: [14.3, 15.55] as const,
  push: 15.55,
};
