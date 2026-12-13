import { cert, getApps, initializeApp, type App, type ServiceAccount } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

/**
 * Firebase Admin — يعمل على الخادم فقط. كل قراءة وكتابة لقاعدة البيانات تمر من هنا،
 * والمتصفح لا يصل إلى Firestore مباشرة أبداً (قواعد الأمان تمنع ذلك).
 *
 * الإعداد بإحدى طريقتين في متغيرات Vercel:
 *  1) FIREBASE_SERVICE_ACCOUNT = محتوى ملف JSON الخاص بحساب الخدمة كاملاً (الأسهل من الجوال)
 *  2) FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY
 */
function credentials(): ServiceAccount {
  const json = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (json) {
    const raw = JSON.parse(json.trim()) as { project_id: string; client_email: string; private_key: string };
    return { projectId: raw.project_id, clientEmail: raw.client_email, privateKey: raw.private_key.replace(/\\n/g, '\n') };
  }
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;
  if (!projectId || !clientEmail || !privateKey) {
    throw new Error('Firebase Admin is not configured: set FIREBASE_SERVICE_ACCOUNT (or FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY)');
  }
  return {
    projectId,
    clientEmail,
    // Vercel يحفظ أسطر المفتاح كنص \n — نعيدها أسطراً حقيقية، ونزيل علامات التنصيص إن نُسخت معه
    privateKey: privateKey.replace(/^"|"$/g, '').replace(/\\n/g, '\n'),
  };
}

type Cache = { app?: App; fs?: Firestore };
const g = globalThis as unknown as { __qhFirebase?: Cache };
const cache: Cache = g.__qhFirebase ?? (g.__qhFirebase = {});

export function adminApp(): App {
  if (!cache.app) cache.app = getApps()[0] ?? initializeApp({ credential: cert(credentials()) });
  return cache.app;
}

export function firestore(): Firestore {
  if (!cache.fs) {
    const fs = getFirestore(adminApp());
    // الحقول غير المعرّفة تُتجاهل بدل أن تُسقط الكتابة
    fs.settings({ ignoreUndefinedProperties: true });
    cache.fs = fs;
  }
  return cache.fs;
}

export function adminAuth(): Auth {
  return getAuth(adminApp());
}
