import { FieldValue, type Firestore } from 'firebase-admin/firestore';
import { BLOOD_TYPES, SUDAN_STATES } from './constants';
import { C } from './models';

const SEED_VERSION = 3;

/**
 * بيانات مرجعية فقط (الولايات، الفصائل، النصوص الموثقة). لا يوجد أي متبرع وهمي.
 * تُكتب مرة واحدة بمعرّفات ثابتة، فلو بدأت نسختان من الخادم معاً لا يتكرر شيء.
 *
 * الإصدار 2: إصلاح ذاتي — إن نقصت أي ولاية من الولايات الثماني عشرة أو أي فصيلة
 * (حذف بالخطأ مثلاً) تُضاف من جديد، دون المساس بما عدّله المدير (الاسم، الجوار، التفعيل).
 */
export async function ensureSeed(fs: Firestore) {
  const marker = fs.collection(C.meta).doc('seed');
  const snap = await marker.get();
  const version = snap.exists ? Number(snap.data()?.version ?? 1) : 0;
  if (version >= SEED_VERSION) return;

  const now = new Date();
  const batch = fs.batch();
  if (version === 0) {
    SUDAN_STATES.forEach((s, i) => batch.set(fs.collection(C.states).doc(s.code), { ...s, order: i, active: true }, { merge: true }));
    BLOOD_TYPES.forEach((code, i) =>
      batch.set(fs.collection(C.bloodTypes).doc(code), { code, note: '', order: i, active: true }, { merge: true }),
    );
    SEED_QUOTES.forEach((q, i) =>
      batch.set(fs.collection(C.quotes).doc(`seed-${i + 1}`), { source: '', active: true, createdAt: now, ...q }, { merge: true }),
    );
  } else {
    const [states, types] = await Promise.all([fs.collection(C.states).get(), fs.collection(C.bloodTypes).get()]);
    const haveStates = new Set(states.docs.map((d) => d.id));
    const haveTypes = new Set(types.docs.map((d) => d.id));
    SUDAN_STATES.forEach((s, i) => {
      if (!haveStates.has(s.code)) batch.set(fs.collection(C.states).doc(s.code), { ...s, order: i, active: true });
    });
    BLOOD_TYPES.forEach((code, i) => {
      if (!haveTypes.has(code)) batch.set(fs.collection(C.bloodTypes).doc(code), { code, note: '', order: i, active: true });
    });
  }
  // الإصدار 3: القضارف تجاور نهر النيل (الإضافة فقط، دون مسح تعديلات الإدارة)
  if (version < 3) {
    batch.set(fs.collection(C.states).doc('GD'), { neighbors: FieldValue.arrayUnion('NR') }, { merge: true });
    batch.set(fs.collection(C.states).doc('NR'), { neighbors: FieldValue.arrayUnion('GD') }, { merge: true });
  }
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
