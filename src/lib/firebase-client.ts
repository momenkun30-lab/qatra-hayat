'use client';

/**
 * إعداد Firebase في المتصفح — لتسجيل الدخول مع Google فقط.
 * هذه القيم عامة بطبيعتها (Firebase يصممها لتكون في المتصفح)، والحماية الحقيقية
 * في قواعد Firestore (تمنع أي وصول مباشر) وفي تحقق الخادم من رمز الدخول.
 * تُحمَّل المكتبة عند الحاجة فقط حتى لا تُثقل بقية الصفحات.
 */
export async function loadFirebaseAuth() {
  const [{ initializeApp, getApps }, m] = await Promise.all([import('firebase/app'), import('firebase/auth')]);
  const config = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };
  if (!config.apiKey || !config.authDomain || !config.projectId) {
    throw Object.assign(new Error('firebase-not-configured'), { code: 'app/not-configured' });
  }
  const app = getApps()[0] ?? initializeApp(config);
  const auth = m.getAuth(app);
  auth.languageCode = 'ar';
  // جلسة Firebase في المتصفح مؤقتة (تُمسح بإغلاق التبويب، ونخرج منها فور إنشاء جلسة الخادم)؛
  // الجلسة الحقيقية كوكي محمي يصدره الخادم
  await m.setPersistence(auth, m.browserSessionPersistence);
  const provider = new m.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return { auth, provider, m };
}
