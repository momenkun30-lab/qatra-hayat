import type { Firestore } from 'firebase-admin/firestore';
import { BLOOD_TYPES, SUDAN_STATES } from './constants';
import { C } from './models';

const SEED_VERSION = 1;

/**
 * بيانات مرجعية فقط (الولايات، الفصائل، النصوص الموثقة). لا يوجد أي متبرع وهمي.
 * تُكتب مرة واحدة بمعرّفات ثابتة، فلو بدأت نسختان من الخادم معاً لا يتكرر شيء.
 */
export async function ensureSeed(fs: Firestore) {
  const marker = fs.collection(C.meta).doc('seed');
  if ((await marker.get()).exists) return;
  const now = new Date();
  const batch = fs.batch();
  SUDAN_STATES.forEach((s, i) => batch.set(fs.collection(C.states).doc(s.code), { ...s, order: i, active: true }, { merge: true }));
  BLOOD_TYPES.forEach((code, i) =>
    batch.set(fs.collection(C.bloodTypes).doc(code), { code, note: '', order: i, active: true }, { merge: true }),
  );
  SEED_QUOTES.forEach((q, i) =>
    batch.set(fs.collection(C.quotes).doc(`seed-${i + 1}`), { source: '', active: true, createdAt: now, ...q }, { merge: true }),
  );
  batch.set(marker, { version: SEED_VERSION, at: now });
  await batch.commit();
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
