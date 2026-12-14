/**
 * ملف البيانات المركزي: الولايات الـ18 ومدنها/محلياتها والولايات المجاورة وبنوك الدم.
 * الولايات والجوار: SUDAN_STATES (constants) · المدن/المحليات: SUDAN_LOCALITIES (localities)
 * بنوك الدم: نصوص الوصف من القائمة المعتمدة (امير).
 *
 * الإحداثيات تقريبية على مستوى المدينة (مركزها)، وليست موقع المبنى بدقة؛ لذلك:
 *  - تظهر في البطاقة عبارة «الموقع على الخريطة تقريبي (مركز المدينة)».
 *  - زر الاتجاهات يبحث في خرائط Google باسم المستشفى والمدينة، فيوصل للمكان الصحيح المسجّل هناك.
 * عدّل lat/lng هنا عند التحقق من موقع بنك بعينه.
 */
export { SUDAN_STATES } from './constants';
export { SUDAN_LOCALITIES, localitiesOf, orderStates } from './localities';

export type BloodBank = {
  id: string;
  stateCode: string;
  /** المدينة / المحلية كما في القائمة المعتمدة */
  city: string;
  /** اسم المدينة كما يُكتب في الوصف (قد يختلف عن اسم المحلية الرسمي) */
  cityLabel: string;
  name: string;
  /** اسم المستشفى للبحث عنه في خرائط Google */
  hospital: string;
  description: string;
  h24?: boolean;
  lat: number;
  lng: number;
};

export const BLOOD_BANKS: BloodBank[] = [
  // 1. البحر الأحمر
  { id: 'rs-portsudan', stateCode: 'RS', city: 'بورتسودان', cityLabel: 'بورتسودان', name: 'بنك الدم المركزي ببورتسودان (فرع معمل استاك القومي)', hospital: 'مستشفى بورتسودان التعليمي', description: 'يقع في محيط مستشفى بورتسودان التعليمي (وسط مدينة بورتسودان)، ويعمل على مدار 24 ساعة.', h24: true, lat: 19.6158, lng: 37.2164 },

  // 2. الخرطوم
  { id: 'kh-ibnsina', stateCode: 'KH', city: 'الخرطوم', cityLabel: 'الخرطوم', name: 'بنك الدم - مستشفى ابن سينا التخصصي (الخرطوم)', hospital: 'مستشفى ابن سينا التخصصي', description: 'حي العمارات، شارع محمد نجيب. (ملاحظة: المقر الرئيسي لبنك الدم المركزي بشارع القصر مسجل حالياً كمغلق مؤقتاً).', lat: 15.574, lng: 32.553 },
  { id: 'kh-alnau', stateCode: 'KH', city: 'كرري', cityLabel: 'أم درمان', name: 'بنك الدم - مستشفى النو التعليمي (أم درمان)', hospital: 'مستشفى النو التعليمي', description: 'ضاحية الثورة، الحارة الثامنة، محلية كرري (إضافة إلى مستشفى أم درمان التعليمي ومستشفى الولادة الدايات).', lat: 15.699, lng: 32.468 },
  { id: 'kh-bahri', stateCode: 'KH', city: 'بحري', cityLabel: 'الخرطوم بحري', name: 'بنوك الدم بالخرطوم بحري', hospital: 'مستشفى بحري التعليمي', description: 'مستشفى بحري التعليمي، مستشفى حاج الصافي، ومستشفى أحمد قاسم.', lat: 15.641, lng: 32.537 },

  // 3. الجزيرة
  { id: 'gz-madani', stateCode: 'GZ', city: 'ود مدني الكبرى', cityLabel: 'ود مدني', name: 'بنك الدم المركزي بود مدني', hospital: 'مستشفى ود مدني التعليمي', description: 'شارع المستشفى بجانب مستشفى ود مدني التعليمي، ويعمل على مدار 24 ساعة.', h24: true, lat: 14.401, lng: 33.519 },
  { id: 'gz-hasaheisa', stateCode: 'GZ', city: 'الحصاحيصا', cityLabel: 'الحصاحيصا', name: 'بنك الدم الفرعي - الحصاحيصا', hospital: 'مستشفى الحصاحيصا', description: 'وحدة بنك دم فرعية داخل المستشفى التعليمي/المرجعي بالحصاحيصا.', lat: 14.75, lng: 33.3 },
  { id: 'gz-managil', stateCode: 'GZ', city: 'المناقل', cityLabel: 'المناقل', name: 'بنك الدم الفرعي - المناقل', hospital: 'مستشفى المناقل', description: 'وحدة بنك دم فرعية داخل المستشفى التعليمي/المرجعي بالمناقل.', lat: 14.25, lng: 32.98 },
  { id: 'gz-rufaa', stateCode: 'GZ', city: 'شرق الجزيرة (رفاعة)', cityLabel: 'رفاعة', name: 'بنك الدم الفرعي - رفاعة', hospital: 'مستشفى رفاعة', description: 'وحدة بنك دم فرعية داخل المستشفى التعليمي/المرجعي برفاعة.', lat: 14.77, lng: 33.35 },
  { id: 'gz-kamlin', stateCode: 'GZ', city: 'الكاملين', cityLabel: 'الكاملين', name: 'بنك الدم الفرعي - الكاملين', hospital: 'مستشفى الكاملين', description: 'وحدة بنك دم فرعية داخل المستشفى التعليمي/المرجعي بالكاملين.', lat: 15.07, lng: 33.18 },

  // 4. نهر النيل
  { id: 'nr-atbara', stateCode: 'NR', city: 'عطبرة', cityLabel: 'عطبرة', name: 'بنك الدم المركزي بعطبرة', hospital: 'مستشفى عطبرة التعليمي', description: 'بالقرب من مستشفى عطبرة التعليمي ومركز القلب.', lat: 17.702, lng: 33.986 },
  { id: 'nr-shendi', stateCode: 'NR', city: 'شندي', cityLabel: 'شندي', name: 'بنك الدم الفرعي - مستشفى شندي التعليمي', hospital: 'مستشفى شندي التعليمي', description: 'داخل مستشفى شندي التعليمي.', lat: 16.692, lng: 33.426 },
  { id: 'nr-damer', stateCode: 'NR', city: 'الدامر', cityLabel: 'الدامر', name: 'بنك الدم الفرعي - مستشفى الدامر التعليمي', hospital: 'مستشفى الدامر التعليمي', description: 'داخل مستشفى الدامر التعليمي.', lat: 17.59, lng: 33.963 },
  { id: 'nr-berber', stateCode: 'NR', city: 'بربر', cityLabel: 'بربر', name: 'بنك الدم الفرعي - مستشفى بربر التعليمي', hospital: 'مستشفى بربر التعليمي', description: 'داخل مستشفى بربر التعليمي.', lat: 18.025, lng: 33.987 },

  // 5. الشمالية
  { id: 'no-dongola', stateCode: 'NO', city: 'دنقلا', cityLabel: 'دنقلا', name: 'بنك الدم المركزي بدنقلا', hospital: 'مستشفى دنقلا التعليمي', description: 'داخل مستشفى دنقلا التخصصي / التعليمي.', lat: 19.174, lng: 30.476 },
  { id: 'no-merowe', stateCode: 'NO', city: 'مروي', cityLabel: 'مروي', name: 'بنك الدم بمدينة مروي الطبية (مستشفى الضمان)', hospital: 'مستشفى الضمان مروي', description: 'بنك دم مركزي متكامل يخدم المنطقة.', lat: 18.477, lng: 31.82 },
  { id: 'no-karima', stateCode: 'NO', city: 'كريمة', cityLabel: 'كريمة', name: 'بنك الدم بمستشفى كريمة', hospital: 'مستشفى كريمة', description: 'داخل مستشفى كريمة.', lat: 18.548, lng: 31.848 },
  { id: 'no-debba', stateCode: 'NO', city: 'الدبة', cityLabel: 'الدبة', name: 'وحدة نقل الدم - مستشفى الدبة', hospital: 'مستشفى الدبة', description: 'وحدة نقل دم داخل مستشفى الدبة.', lat: 18.05, lng: 30.95 },
  { id: 'no-halfa', stateCode: 'NO', city: 'وادي حلفا', cityLabel: 'وادي حلفا', name: 'وحدة نقل الدم - مستشفى وادي حلفا', hospital: 'مستشفى وادي حلفا', description: 'وحدة نقل دم داخل مستشفى وادي حلفا.', lat: 21.8, lng: 31.35 },

  // 6. كسلا
  { id: 'ka-kassala', stateCode: 'KA', city: 'كسلا', cityLabel: 'كسلا', name: 'بنك الدم المركزي بكسلا', hospital: 'مستشفى كسلا التعليمي', description: 'داخل مجمع مستشفى كسلا التعليمي.', lat: 15.451, lng: 36.4 },
  { id: 'ka-newhalfa', stateCode: 'KA', city: 'حلفا الجديدة', cityLabel: 'حلفا الجديدة', name: 'بنك الدم الفرعي - مستشفى حلفا الجديدة', hospital: 'مستشفى حلفا الجديدة', description: 'داخل مستشفى حلفا الجديدة.', lat: 15.323, lng: 35.6 },
  { id: 'ka-khashm', stateCode: 'KA', city: 'خشم القربة', cityLabel: 'خشم القربة', name: 'بنك الدم الفرعي - مستشفى خشم القربة', hospital: 'مستشفى خشم القربة', description: 'داخل مستشفى خشم القربة.', lat: 14.966, lng: 35.904 },

  // 7. القضارف
  { id: 'gd-gedaref', stateCode: 'GD', city: 'بلدية القضارف', cityLabel: 'القضارف', name: 'بنك الدم المركزي بالقضارف', hospital: 'مستشفى القضارف التعليمي', description: 'بالقرب من مستشفى القضارف التعليمي ومستشفى النساء والتوليد.', lat: 14.035, lng: 35.384 },
  { id: 'gd-fau', stateCode: 'GD', city: 'الفاو', cityLabel: 'الفاو', name: 'بنك الدم الفرعي - مدينة الفاو', hospital: 'مستشفى الفاو', description: 'داخل المستشفى المرجعي في مدينة الفاو.', lat: 14.2, lng: 34.08 },
  { id: 'gd-rahad', stateCode: 'GD', city: 'الرهد (الحواتة)', cityLabel: 'الرهد', name: 'بنك الدم الفرعي - مدينة الرهد', hospital: 'مستشفى الرهد القضارف', description: 'داخل المستشفى المرجعي في مدينة الرهد.', lat: 14.45, lng: 33.93 },

  // 8. سنار
  { id: 'si-sennar', stateCode: 'SI', city: 'سنار', cityLabel: 'سنار', name: 'بنك الدم الرئيسي بسنار', hospital: 'مستشفى سنار التعليمي', description: 'داخل مستشفى سنار التعليمي.', lat: 13.55, lng: 33.633 },
  { id: 'si-singa', stateCode: 'SI', city: 'سنجة', cityLabel: 'سنجة', name: 'بنك الدم الفرعي - مستشفى سنجة التعليمي', hospital: 'مستشفى سنجة التعليمي', description: 'داخل مستشفى سنجة التعليمي.', lat: 13.149, lng: 33.931 },
  { id: 'si-dinder', stateCode: 'SI', city: 'الدندر', cityLabel: 'الدندر', name: 'بنك الدم الفرعي - مستشفى الدندر', hospital: 'مستشفى الدندر', description: 'داخل مستشفى الدندر.', lat: 13.335, lng: 34.1 },
  { id: 'si-suki', stateCode: 'SI', city: 'السوكي', cityLabel: 'السوكي', name: 'بنك الدم الفرعي - مستشفى السوكي', hospital: 'مستشفى السوكي', description: 'داخل مستشفى السوكي.', lat: 13.396, lng: 33.904 },

  // 9. النيل الأبيض
  { id: 'nw-kosti', stateCode: 'NW', city: 'كوستي', cityLabel: 'كوستي', name: 'بنك الدم المركزي بكوستي', hospital: 'مستشفى كوستي التعليمي', description: 'داخل مستشفى كوستي التعليمي.', lat: 13.163, lng: 32.664 },
  { id: 'nw-rabak', stateCode: 'NW', city: 'ربك', cityLabel: 'ربك', name: 'بنك الدم الفرعي - مستشفى ربك التعليمي', hospital: 'مستشفى ربك التعليمي', description: 'داخل مستشفى ربك التعليمي.', lat: 13.18, lng: 32.74 },
  { id: 'nw-dueim', stateCode: 'NW', city: 'الدويم', cityLabel: 'الدويم', name: 'بنك الدم الفرعي - مستشفى الدويم التعليمي', hospital: 'مستشفى الدويم التعليمي', description: 'داخل مستشفى الدويم التعليمي.', lat: 13.996, lng: 32.31 },

  // 10. النيل الأزرق
  { id: 'nb-damazin', stateCode: 'NB', city: 'الدمازين', cityLabel: 'الدمازين', name: 'بنك الدم المركزي بالدمازين', hospital: 'مستشفى الدمازين التعليمي', description: 'داخل مستشفى الدمازين التعليمي، مع وحدة فرعية بمستشفى الروصيرص.', lat: 11.789, lng: 34.359 },

  // 11. شمال كردفان
  { id: 'kn-obeid', stateCode: 'KN', city: 'شيكان (الأبيض)', cityLabel: 'الأبيض', name: 'بنك الدم المركزي بالأبيض', hospital: 'مستشفى الأبيض التعليمي', description: 'داخل مستشفى الأبيض التعليمي (إضافة إلى مستشفى الضمان بالأبيض).', lat: 13.184, lng: 30.217 },
  { id: 'kn-umruwaba', stateCode: 'KN', city: 'أم روابة', cityLabel: 'أم روابة', name: 'بنك الدم الفرعي - مستشفى أم روابة', hospital: 'مستشفى أم روابة', description: 'داخل مستشفى أم روابة.', lat: 12.906, lng: 31.216 },
  { id: 'kn-rahad', stateCode: 'KN', city: 'الرهد أبو دكنة', cityLabel: 'الرهد', name: 'بنك الدم الفرعي - مستشفى الرهد', hospital: 'مستشفى الرهد شمال كردفان', description: 'داخل مستشفى الرهد.', lat: 12.717, lng: 30.65 },

  // 12. جنوب كردفان
  { id: 'ks-kadugli', stateCode: 'KS', city: 'كادوقلي', cityLabel: 'كادوقلي', name: 'بنك الدم - مستشفى كادوقلي التعليمي', hospital: 'مستشفى كادوقلي التعليمي', description: 'من بنوك الدم الرئيسية بالولاية، داخل مستشفى كادوقلي التعليمي.', lat: 11.011, lng: 29.718 },
  { id: 'ks-dilling', stateCode: 'KS', city: 'الدلنج', cityLabel: 'الدلنج', name: 'بنك الدم - مستشفى الدلنج التعليمي', hospital: 'مستشفى الدلنج التعليمي', description: 'من بنوك الدم الرئيسية بالولاية، داخل مستشفى الدلنج التعليمي.', lat: 12.05, lng: 29.65 },

  // 13. غرب كردفان
  { id: 'gk-fula', stateCode: 'GK', city: 'الفولة', cityLabel: 'الفولة', name: 'بنك الدم - مستشفى الفولة', hospital: 'مستشفى الفولة', description: 'داخل مستشفى الفولة.', lat: 11.72, lng: 28.34 },
  { id: 'gk-nahud', stateCode: 'GK', city: 'النهود', cityLabel: 'النهود', name: 'بنك الدم - مستشفى النهود التعليمي', hospital: 'مستشفى النهود التعليمي', description: 'داخل مستشفى النهود التعليمي.', lat: 12.7, lng: 28.43 },
  { id: 'gk-babanusa', stateCode: 'GK', city: 'بابنوسة', cityLabel: 'بابنوسة', name: 'بنك الدم - مستشفى بابنوسة', hospital: 'مستشفى بابنوسة', description: 'داخل مستشفى بابنوسة.', lat: 11.333, lng: 27.81 },

  // 14. شمال دارفور
  { id: 'dn-fasher', stateCode: 'DN', city: 'الفاشر', cityLabel: 'الفاشر', name: 'بنك الدم المركزي بالفاشر', hospital: 'مستشفى الفاشر التعليمي', description: 'داخل مستشفى الفاشر التعليمي (المستشفى الجنوبي / المستشفى السعودي).', lat: 13.628, lng: 25.35 },

  // 15. جنوب دارفور
  { id: 'ds-nyala', stateCode: 'DS', city: 'بلدية نيالا', cityLabel: 'نيالا', name: 'بنك الدم المركزي بنيالا', hospital: 'مستشفى نيالا التعليمي', description: 'داخل مستشفى نيالا التعليمي والمستشفى التركي بنيالا.', lat: 12.052, lng: 24.881 },

  // 16. غرب دارفور
  { id: 'dw-geneina', stateCode: 'DW', city: 'الجنينة', cityLabel: 'الجنينة', name: 'بنك الدم بالجنينة', hospital: 'مستشفى الجنينة التعليمي', description: 'داخل مستشفى الجنينة التعليمي.', lat: 13.452, lng: 22.447 },

  // 17. شرق دارفور
  { id: 'de-daein', stateCode: 'DE', city: 'الضعين', cityLabel: 'الضعين', name: 'بنك الدم المركزي بالضعين', hospital: 'مستشفى الضعين التعليمي', description: 'داخل مستشفى الضعين التعليمي.', lat: 11.462, lng: 26.126 },

  // 18. وسط دارفور
  { id: 'dc-zalingei', stateCode: 'DC', city: 'زالنجي', cityLabel: 'زالنجي', name: 'بنك الدم بزالنجي', hospital: 'مستشفى زالنجي التعليمي', description: 'داخل مستشفى زالنجي التعليمي.', lat: 12.909, lng: 23.474 },
];

/** رابط الاتجاهات في خرائط Google: باسم المستشفى والمدينة (أدق من الإحداثيات التقريبية) */
export function directionsFor(b: Pick<BloodBank, 'hospital' | 'cityLabel'>): string {
  const q = `${b.hospital}، ${b.cityLabel}، السودان`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`;
}

/** تطبيع عربي للبحث: بلا تشكيل، توحيد الألف والتاء المربوطة والياء */
export function normalizeAr(s: string): string {
  return s
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[()\-–—،,.]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}
