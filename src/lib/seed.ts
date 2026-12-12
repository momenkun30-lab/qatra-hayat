import { BLOOD_TYPES, SUDAN_STATES } from './constants';
import { BloodTypeModel, Quote, State } from './models';

/**
 * بيانات مرجعية فقط (الولايات، الفصائل، النصوص الموثقة). لا يوجد أي متبرع وهمي.
 * تُضاف مرة واحدة عند أول اتصال إذا كانت المجموعات فارغة.
 */
export async function ensureSeed() {
  if ((await State.estimatedDocumentCount()) === 0) {
    await State.insertMany(
      SUDAN_STATES.map((s, i) => ({ ...s, order: i, active: true })),
      { ordered: false },
    ).catch(() => undefined);
  }
  if ((await BloodTypeModel.estimatedDocumentCount()) === 0) {
    await BloodTypeModel.insertMany(
      BLOOD_TYPES.map((code, i) => ({ code, order: i, active: true })),
      { ordered: false },
    ).catch(() => undefined);
  }
  if ((await Quote.estimatedDocumentCount()) === 0) {
    await Quote.insertMany(SEED_QUOTES).catch(() => undefined);
  }
}

const SEED_QUOTES = [
  { kind: 'human', text: 'قد تكون قطرة دم منك بداية حياة جديدة.', placements: ['intro', 'home'] },
  { kind: 'human', text: 'في مكان ما، هناك إنسان ينتظر فرصة للحياة.', placements: ['intro'] },
  { kind: 'human', text: 'كن سبباً في استمرار حكاية إنسان.', placements: ['intro', 'register'] },
  { kind: 'human', text: 'لا تنتظر أن تكون بطلاً، فقد تكون قطرة دمك كافية.', placements: ['intro', 'home'] },
  { kind: 'human', text: 'أعظم العطاء أن تمنح إنساناً فرصة جديدة للحياة.', placements: ['about'] },
  { kind: 'human', text: 'قطرة منك، أمل لهم.', placements: ['intro', 'register_done'] },
  { kind: 'human', text: 'نبحث معك عن فرصة جديدة للحياة.', placements: ['search'] },
  {
    kind: 'quran',
    text: '﴿وَمَنْ أَحْيَاهَا فَكَأَنَّمَا أَحْيَا النَّاسَ جَمِيعًا﴾',
    source: 'سورة المائدة، الآية 32',
    placements: ['home'],
  },
  {
    kind: 'quran',
    text: '﴿وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَى﴾',
    source: 'سورة المائدة، الآية 2',
    placements: ['register'],
  },
  {
    kind: 'hadith',
    text: '«واللهُ في عونِ العبدِ ما كان العبدُ في عونِ أخيه»',
    source: 'صحيح مسلم، رقم 2699',
    placements: ['register_done'],
  },
  {
    kind: 'hadith',
    text: '«مَثَلُ المؤمنين في تَوادِّهم وتَراحُمِهم وتَعاطُفِهم مَثَلُ الجسدِ، إذا اشتكى منه عضوٌ تداعى له سائرُ الجسدِ بالسَّهَرِ والحُمَّى»',
    source: 'متفق عليه: البخاري 6011، ومسلم 2586 واللفظ له',
    placements: ['about'],
  },
  {
    kind: 'hadith',
    text: '«ومن فرَّج عن مسلمٍ كُربةً فرَّج اللهُ عنه كُربةً من كُرُباتِ يومِ القيامة»',
    source: 'صحيح البخاري 2442، وصحيح مسلم 2580',
    placements: ['search'],
  },
];
