import { z } from 'zod';
import { BLOOD_TYPES, DONATION_TYPES, QUOTE_KINDS, QUOTE_PLACEMENTS, REPORT_REASONS } from './constants';
import { normalizeSudanPhone } from './phone';
import { isLocalityOf } from './localities';

/** معرّف مستند Firestore: مصدر واحد لكل المسارات */
const docId = () => z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);

/** رقم جوال سوداني يُوحَّد إلى +249XXXXXXXXX */
const sudanPhone = (required: string) =>
  z.string({ required_error: required }).transform((v, ctx) => {
    const n = normalizeSudanPhone(v);
    if (!n) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: v.trim() ? 'اكتب رقم جوال سوداني صحيح، مثل 0912345678' : required });
      return z.NEVER;
    }
    return n;
  });

const text = (min: number, max: number, label: string) =>
  z
    .string({ required_error: `${label} مطلوب` })
    .trim()
    .min(min, `${label} قصير جداً`)
    .max(max, `${label} طويل جداً`)
    .refine((v) => !/[<>]/.test(v), `${label} يحتوي على رموز غير مسموحة`);

export const donorSchema = z.object({
  fullName: text(3, 80, 'الاسم'),
  bloodType: z.enum(BLOOD_TYPES, { errorMap: () => ({ message: 'اختر فصيلة الدم' }) }),
  phone: sudanPhone('رقم الهاتف مطلوب'),
  phone2: sudanPhone('رقم التواصل الثاني مطلوب'),
  email: z
    .string({ required_error: 'البريد الإلكتروني مطلوب' })
    .trim()
    .toLowerCase()
    .max(120, 'البريد طويل جداً')
    .email('اكتب بريداً إلكترونياً صحيحاً'),
  stateCode: z.string().regex(/^[A-Z]{2}$/, 'اختر الولاية'),
  city: z.string({ required_error: 'اختر المدينة / المحلية' }).trim().min(1, 'اختر المدينة / المحلية'),
  age: z.coerce
    .number({ required_error: 'اكتب عمرك', invalid_type_error: 'اكتب عمرك بالأرقام' })
    .int('اكتب عمرك بالسنوات')
    .min(18, 'يجب أن يكون عمر المتبرع 18 سنة على الأقل')
    .max(65, 'يجب ألا يزيد عمر المتبرع على 65 سنة'),
  // بحسب سياسة المنصة: لا يُقبل تسجيل من يعاني من مرض مزمن (لا تُرسل أي تفاصيل صحية)
  hasChronicDisease: z.literal(false, {
    errorMap: () => ({ message: 'لسلامتك وسلامة المريض لا يمكن التسجيل مع وجود مرض مزمن' }),
  }),
  sex: z.enum(['male', 'female'], { errorMap: () => ({ message: 'اختر الجنس' }) }),
  showPhone: z.literal(true, { errorMap: () => ({ message: 'الموافقة مطلوبة ليظهر رقمك للباحثين' }) }),
  showOnLeaderboard: z.boolean().optional().default(false),
  locationConsent: z.boolean().optional().default(false),
}).superRefine((v, ctx) => {
  // المحلية يجب أن تكون من محليات الولاية المختارة (القائمة المعتمدة)
  if (v.stateCode && v.city && !isLocalityOf(v.stateCode, v.city)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['city'], message: 'اختر المدينة / المحلية من القائمة' });
  }
  if (v.phone && v.phone2 && v.phone === v.phone2) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['phone2'], message: 'اكتب رقماً مختلفاً عن الرقم الأول' });
  }
});
export type DonorInput = z.infer<typeof donorSchema>;

export const donationSchema = z.object({
  donatedAt: z.coerce.date({ errorMap: () => ({ message: 'تاريخ غير صالح' }) }),
  type: z.enum(Object.keys(DONATION_TYPES) as [keyof typeof DONATION_TYPES, ...(keyof typeof DONATION_TYPES)[]]),
  customUntil: z
    .union([z.literal(''), z.null(), z.coerce.date()])
    .optional()
    .transform((v) => (v instanceof Date ? v : null)),
});

export const statusSchema = z.object({
  action: z.enum(['confirm', 'show', 'hide']),
});

export const reportSchema = z.object({
  donorId: docId(),
  reason: z.enum(Object.keys(REPORT_REASONS) as [keyof typeof REPORT_REASONS, ...(keyof typeof REPORT_REASONS)[]]),
  note: z.string().trim().max(500).optional().default(''),
});

export const revealSchema = z.object({
  donorId: docId(),
  token: z.string().max(4096).optional(),
});

export const quoteSchema = z
  .object({
    text: text(3, 400, 'النص'),
    kind: z.enum(Object.keys(QUOTE_KINDS) as [keyof typeof QUOTE_KINDS, ...(keyof typeof QUOTE_KINDS)[]]),
    source: z.string().trim().max(200).optional().default(''),
    placements: z
      .array(z.enum(Object.keys(QUOTE_PLACEMENTS) as [keyof typeof QUOTE_PLACEMENTS, ...(keyof typeof QUOTE_PLACEMENTS)[]]))
      .min(1, 'اختر مكاناً واحداً على الأقل'),
    active: z.boolean().optional().default(true),
  })
  .refine((q) => q.kind === 'human' || q.source.length >= 3, {
    message: 'المصدر إلزامي للآيات والأحاديث',
    path: ['source'],
  });

/** معرّف مستند Firestore (معرّف المستخدم أو المعرّف التلقائي) */
export const objectId = docId();

export const donationReviewSchema = z.object({
  status: z.enum(['confirmed', 'rejected']),
});

/** رابط خرائط اختياري: https فقط ومن خرائط Google */
const mapsUrl = z
  .string()
  .trim()
  .max(500)
  .optional()
  .default('')
  .refine((v) => {
    if (!v) return true;
    try {
      const u = new URL(v);
      return u.protocol === 'https:' && /(^|\.)(google\.[a-z.]+|goo\.gl)$/.test(u.hostname);
    } catch {
      return false;
    }
  }, 'ضع رابطاً من خرائط Google أو اترك الخانة فارغة');

export const requestSchema = z.object({
  bloodType: z.enum(BLOOD_TYPES, { errorMap: () => ({ message: 'اختر فصيلة الدم المطلوبة' }) }),
  stateCode: z.string().regex(/^[A-Z]{2}$/, 'اختر الولاية'),
  city: z.string({ required_error: 'اختر المدينة / المحلية' }).trim().min(1, 'اختر المدينة / المحلية'),
  units: z.coerce.number({ invalid_type_error: 'اكتب عدد الوحدات' }).int('عدد صحيح فقط').min(1, 'وحدة واحدة على الأقل').max(10, '10 وحدات كحد أقصى'),
  facility: text(3, 120, 'اسم المستشفى أو بنك الدم'),
  facilityAddress: z.string().trim().max(200, 'العنوان طويل جداً').refine((v) => !/[<>]/.test(v), 'العنوان يحتوي على رموز غير مسموحة').optional().default(''),
  mapsUrl,
  note: z.string().trim().max(300, 'الملاحظة طويلة جداً').refine((v) => !/[<>]/.test(v), 'الملاحظة تحتوي على رموز غير مسموحة').optional().default(''),
  urgency: z.enum(['urgent', 'normal']).default('urgent'),
}).superRefine((v, ctx) => {
  if (v.stateCode && v.city && !isLocalityOf(v.stateCode, v.city)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['city'], message: 'اختر المدينة / المحلية من القائمة' });
  }
});
export type RequestInput = z.infer<typeof requestSchema>;

export const requestReviewSchema = z.object({
  action: z.enum(['approve', 'reject']),
  note: z.string().trim().max(300).optional().default(''),
});

export const requestOwnerSchema = z.object({
  action: z.enum(['fulfilled', 'cancel']),
});

export const pushSubSchema = z.object({
  endpoint: z.string().url().max(1000).refine((v) => v.startsWith('https://'), 'endpoint'),
  keys: z.object({
    p256dh: z.string().regex(/^[A-Za-z0-9_-]{20,200}={0,2}$/),
    auth: z.string().regex(/^[A-Za-z0-9_-]{8,100}={0,2}$/),
  }),
});

export const locationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
