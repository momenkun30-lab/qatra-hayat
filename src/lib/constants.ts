export const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type BloodType = (typeof BLOOD_TYPES)[number];

export type StateSeed = { code: string; nameAr: string; nameEn: string; neighbors: string[] };

/**
 * ولايات السودان الثماني عشرة (رموز ISO 3166-2:SD).
 * خريطة التجاور مسودة قابلة للتعديل من لوحة الإدارة.
 */
export const SUDAN_STATES: StateSeed[] = [
  { code: 'KH', nameAr: 'الخرطوم', nameEn: 'Khartoum', neighbors: ['GZ', 'NR', 'NW', 'KN', 'NO', 'KA'] },
  { code: 'GZ', nameAr: 'الجزيرة', nameEn: 'Gezira', neighbors: ['KH', 'NW', 'SI', 'GD', 'KA'] },
  { code: 'GD', nameAr: 'القضارف', nameEn: 'Gedaref', neighbors: ['KA', 'GZ', 'SI'] },
  { code: 'KA', nameAr: 'كسلا', nameEn: 'Kassala', neighbors: ['RS', 'NR', 'KH', 'GZ', 'GD'] },
  { code: 'RS', nameAr: 'البحر الأحمر', nameEn: 'Red Sea', neighbors: ['NR', 'KA'] },
  { code: 'NR', nameAr: 'نهر النيل', nameEn: 'River Nile', neighbors: ['NO', 'KH', 'KA', 'RS'] },
  { code: 'NO', nameAr: 'الشمالية', nameEn: 'Northern', neighbors: ['NR', 'KH', 'KN', 'DN'] },
  { code: 'NW', nameAr: 'النيل الأبيض', nameEn: 'White Nile', neighbors: ['KH', 'GZ', 'SI', 'KN', 'KS'] },
  { code: 'NB', nameAr: 'النيل الأزرق', nameEn: 'Blue Nile', neighbors: ['SI'] },
  { code: 'SI', nameAr: 'سنار', nameEn: 'Sennar', neighbors: ['GZ', 'GD', 'NB', 'NW'] },
  { code: 'KN', nameAr: 'شمال كردفان', nameEn: 'North Kordofan', neighbors: ['NO', 'KH', 'NW', 'KS', 'GK', 'DN'] },
  { code: 'KS', nameAr: 'جنوب كردفان', nameEn: 'South Kordofan', neighbors: ['KN', 'NW', 'GK'] },
  { code: 'GK', nameAr: 'غرب كردفان', nameEn: 'West Kordofan', neighbors: ['KN', 'KS', 'DE', 'DS', 'DN'] },
  { code: 'DN', nameAr: 'شمال دارفور', nameEn: 'North Darfur', neighbors: ['NO', 'KN', 'GK', 'DE', 'DS', 'DC', 'DW'] },
  { code: 'DS', nameAr: 'جنوب دارفور', nameEn: 'South Darfur', neighbors: ['DN', 'DE', 'GK', 'DC'] },
  { code: 'DW', nameAr: 'غرب دارفور', nameEn: 'West Darfur', neighbors: ['DN', 'DC'] },
  { code: 'DE', nameAr: 'شرق دارفور', nameEn: 'East Darfur', neighbors: ['DN', 'DS', 'GK'] },
  { code: 'DC', nameAr: 'وسط دارفور', nameEn: 'Central Darfur', neighbors: ['DW', 'DN', 'DS'] },
];

export const DONATION_TYPES = {
  whole_blood: 'دم كامل',
  platelets: 'صفائح دموية (بالفصادة)',
  plasma: 'بلازما (بالفصادة)',
  double_red: 'كريات حمراء مزدوجة',
} as const;
export type DonationType = keyof typeof DONATION_TYPES;

export const REPORT_REASONS = {
  wrong_number: 'الرقم خاطئ أو لا يعمل',
  not_responding: 'لا يرد إطلاقاً',
  not_donor: 'قال إنه ليس متبرعاً',
  abuse: 'سلوك مسيء أو طلب مقابل مادي',
  other: 'سبب آخر',
} as const;
export type ReportReason = keyof typeof REPORT_REASONS;

export const QUOTE_PLACEMENTS = {
  intro: 'شاشة الافتتاح',
  home: 'الصفحة الرئيسية',
  search: 'صفحة البحث',
  register: 'صفحة التسجيل',
  register_done: 'بعد التسجيل',
  about: 'عن المنصة',
} as const;
export type QuotePlacement = keyof typeof QUOTE_PLACEMENTS;

export const QUOTE_KINDS = { human: 'عبارة إنسانية', quran: 'آية قرآنية', hadith: 'حديث نبوي' } as const;
export type QuoteKind = keyof typeof QUOTE_KINDS;

/** حد كشف الأرقام لكل جهاز في الساعة */
export const REVEAL_LIMIT_PER_HOUR = 10;
/** عدد البلاغات من أجهزة مختلفة الذي يوقف البطاقة حتى المراجعة */
export const REPORTS_TO_SUSPEND = 3;

/** الموقع الرسمي لشركة SD GENESIS — مصدر واحد لكل روابط الشركة في المنصة (التواصل، بوابة الزمن) */
export const SD_GENESIS_URL = 'https://sd-genesis.vercel.app/';
