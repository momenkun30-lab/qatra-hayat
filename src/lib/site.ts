/** عنوان الموقع العام (للروابط في الرسائل والبيانات الوصفية) — يُستخدم في الخادم فقط */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://qatra-hayat.vercel.app').replace(/\/+$/, '');
