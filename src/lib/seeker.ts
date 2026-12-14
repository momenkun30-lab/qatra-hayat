import { unitsLabel } from './format';

/**
 * تفاصيل الباحث لتجهيز رسالة المتبرع.
 * تُحفظ في هذا الجهاز فقط (sessionStorage) ولا تُرسل إلى المنصة أبداً.
 */
export type SeekerDetails = {
  phone1: string;
  phone2: string;
  hospital: string;
  /** موقع بنك الدم: وصف أو رابط خرائط */
  bankLocation: string;
  reason: string;
  units: number;
  patientName: string;
  /** آخر ولاية ومحلية اختارهما الباحث (لإعادة تعبئة النموذج فقط) */
  stateCode?: string;
  area?: string;
};

export const SEEKER_KEY = 'qh_seeker_details';

export function loadSeeker(): SeekerDetails | null {
  try {
    const raw = window.sessionStorage.getItem(SEEKER_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as SeekerDetails;
    return d && d.patientName && d.phone1 && typeof d.bankLocation === 'string' ? d : null;
  } catch {
    return null;
  }
}

export function saveSeeker(d: SeekerDetails) {
  try {
    window.sessionStorage.setItem(SEEKER_KEY, JSON.stringify(d));
  } catch {
    /* التخزين غير متاح: تبقى الرسالة المختصرة */
  }
}

/** +249912345678 → 0912345678 (الصيغة المألوفة محلياً) */
export function localPhone(e164: string): string {
  return e164.startsWith('+249') ? `0${e164.slice(4)}` : e164;
}

/**
 * رسالة المتبرع — نص امير كما كتبه وبترتيبه:
 * الفصيلة · الولاية · المستشفى · موقع بنك الدم · اسم المريض · السبب · الكمية · رقم ١ · رقم ٢
 * (تنسيق واتساب: *عريض* و_مائل_)
 */
export function buildDonorMessage(params: { stateName: string; bloodType: string; details: SeekerDetails | null; city?: string }): string {
  const { stateName, bloodType, details, city } = params;
  const cityLine = city ? [`🏙️ *المدينة:* ${city}`] : [];
  const fields = details
    ? [
        `🩸 *الفصيلة:* ${bloodType}`,
        `📍 *الولاية:* ${stateName}`,
        ...cityLine,
        `🏥 *المستشفى:* ${details.hospital}`,
        `📌 *موقع بنك الدم:* ${details.bankLocation}`,
        `👤 *اسم المريض:* ${details.patientName}`,
        `📋 *السبب:* ${details.reason}`,
        `💉 *الكمية:* ${unitsLabel(details.units)}`,
        `📞 *رقم ١:* ${localPhone(details.phone1)}`,
        `📞 *رقم ٢:* ${localPhone(details.phone2)}`,
      ]
    : [`🩸 *الفصيلة:* ${bloodType}`, `📍 *الولاية:* ${stateName}`, ...cityLine];
  return [
    'السلام عليكم، آسف على الرسالة دي، أنا لقيت رقمك من منصة *قطرة حياة*، وما كتبت ليك إلا لأن ما عندي غيرك بعد الله.',
    '',
    ...fields,
    '',
    '━━━━━━━━━━━━',
    '',
    'أنا ما بقدر أقول ليك الكلام دا بسهولة، بس الحقيقة إنو في إنسان هسا قدامي بيتألم، وعينيه في عيني، وكل اللي بقدر أعملو إنو أبعت رسالة لزول ما بعرفو وأقول ليهو بالله عليك ساعدنا.',
    '',
    'الدم دا ما بنشتريه، ما بنستلفه، ما بنلقاه في أي حتة، الدم دا عندك *أنت*، وقطرة واحدة منك تعني إنو القلب دا ما بيقف، وإنو الشخص دا بيقوم تاني، وإنو في ناس بتحبو ح يلاقوه بكرة.',
    '',
    'بالله عليك، لو تقدر، ما تخلي الوقت يفوت.',
    '',
    'وجزاك الله خير، وجعل قطرتك دي نوراً في قبرك، وثقلاً في ميزانك يوم القيامة، وكتب ليك أجر كل نفس بتعيش بسببك، آمين. 🤲',
    '',
    '*قطرة حياة* 🩸 _قطرة منك، حياة لغيرك._',
  ].join('\n');
}
