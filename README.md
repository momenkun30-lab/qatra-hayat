# قطرة حياة | QATRA HAYAT

المنصة السودانية للتبرع بالدم وإنقاذ الأرواح — تطوير **SD Genesis for Modern Technology Co. Ltd**.

- بحث بلا تسجيل حسب الولاية والفصيلة، يتوسع بالحلقات (الولاية ← المجاورة ← الأبعد ← كل السودان) بموافقة المستخدم.
- تسجيل المتبرع بحساب Google واستمارة بخطوتين.
- نظام توفر طبي: فترة راحة تلقائية بعد كل تبرع، تذكير، وتأكيد جاهزية قبل الظهور مجدداً.
- حماية الأرقام: لا يظهر الرقم إلا بضغطة، بحد 10 أرقام لكل جهاز في الساعة، مع Cloudflare Turnstile اختيارياً.
- لوحة إدارة مخفية: المتبرعون، الحسابات، البلاغات، الولايات والتجاور، الفصائل، النصوص، سجل الإجراءات.

## التقنيات
Next.js 15 (App Router) · TypeScript · Tailwind CSS · Firebase (Authentication + Firestore عبر Firebase Admin على الخادم فقط) · Zod · Vercel Cron.

## خطوات الإطلاق (من الجوال)

### 1. Firebase Console (console.firebase.google.com)
1. **Add project** باسم `qatra-hayat` (يمكن إيقاف Google Analytics).
2. **Authentication ← Get started ← Sign-in method ← Google ← Enable**، واختر بريد الدعم، ثم Save.
3. **Authentication ← Settings ← Authorized domains ← Add domain**: أضف نطاق موقعك، مثل `qatra-hayat.vercel.app`.
4. **Firestore Database ← Create database**: اختر **Production mode** وموقعاً قريباً (مثل `eur3` أو `europe-west`).
5. **Firestore ← Rules**: الصق محتوى ملف `firestore.rules` (يمنع أي وصول مباشر من المتصفحات) ثم **Publish**.
6. **⚙️ Project settings ← General ← Your apps ← أيقونة الويب `</>`**: سجّل تطبيقاً باسم «قطرة حياة» وانسخ `apiKey` و`authDomain` و`projectId` و`appId`.
7. **⚙️ Project settings ← Service accounts ← Generate new private key**: يُنزَّل ملف JSON — هذا مفتاح سري، لا ترسله لأحد ولا ترفعه إلى GitHub.

> الولايات الـ18 والفصائل والنصوص الموثقة تُضاف تلقائياً عند أول تشغيل. لا توجد أي بيانات متبرعين وهمية.
> كل الاستعلامات مصممة لتعمل بالفهارس التلقائية، فلا تحتاج إلى إنشاء أي فهرس (Index) يدوياً.

### 2. Vercel ← Settings ← Environment Variables
| المتغير | القيمة |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT` | محتوى ملف JSON الخاص بحساب الخدمة **كاملاً** (من `{` إلى `}`) |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | قيمة `apiKey` |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | قيمة `authDomain` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | قيمة `projectId` |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | قيمة `appId` |
| `APP_SECRET` و`CRON_SECRET` | نص عشوائي طويل (32 حرفاً أو أكثر) لكل منهما |
| `ADMIN_EMAILS` | بريد Google الخاص بك ليصبح حسابك مديراً تلقائياً |
| `NEXT_PUBLIC_SITE_URL` (اختياري) | عنوان الموقع إن تغيّر النطاق؛ الافتراضي `https://qatra-hayat.vercel.app` |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` و`VAPID_PRIVATE_KEY` | مفتاحا إشعارات الهاتف لطلبات الدم (الخاص من نوع Secret). بدونهما تعمل الطلبات دون إشعارات |

ثم **Deployments ← ⋯ ← Redeploy**. مهمة Cron اليومية مفعّلة عبر `vercel.json`.
المتغيرات القديمة (`MONGODB_URI` و`GOOGLE_CLIENT_ID` و`GOOGLE_CLIENT_SECRET` و`NEXTAUTH_URL` و`NEXTAUTH_SECRET`) لم تعد مستخدمة ويمكن حذفها.

### 3. أين ترى البيانات؟
- **لوحة إدارة الموقع** `/admin`: المتبرعون، الحسابات، التبرعات، البلاغات، الولايات، الفصائل، المحتوى.
- **Firebase Console**: المستخدمون في Authentication ← Users، والبيانات الخام في Firestore Database ← Data.

### 4. اختياري
- **Cloudflare Turnstile** (حماية الأرقام من البوتات): أنشئ Widget وضع المفتاحين `NEXT_PUBLIC_TURNSTILE_SITE_KEY` و`TURNSTILE_SECRET_KEY`، وأضف نطاقك في إعدادات الـ Widget.
- **Resend** (بريد «عدت متاحاً»): ضع `RESEND_API_KEY` و`EMAIL_FROM` بنطاق موثّق.

## قائمة الاختبار بعد النشر
1. فتح الموقع: المقدمة تظهر ثم الخياران. زيارة ثانية: نسخة قصيرة.
2. «أبحث عن متبرع» بدون حساب ← اختيار ولاية وفصيلة ← رسالة «لنوسّع الدائرة» عند عدم وجود نتائج.
3. «أريد التبرع» ← Google ← الاستمارة بخطوتين ← الملف الشخصي.
4. محاولة التسجيل بنفس الرقم من حساب آخر ← رسالة «هذا الرقم مسجّل».
5. البحث بنفس الولاية والفصيلة ← يظهر المتبرع ← «إظهار الرقم» ← اتصال وواتساب.
6. «سجّلت تبرعاً» ← يختفي من «متاح الآن» ويظهر في «فترة راحة».
7. «إخفائي من البحث» ← لا يظهر في البحث.
8. `/admin` من حساب غير مدير ← صفحة غير موجودة. من حساب المدير ← اللوحة.
9. البلاغ من 3 أجهزة مختلفة ← البطاقة تتوقف حتى المراجعة.
10. الجوال والكمبيوتر: كل الصفحات بعرض 360px و1280px.

## الأوامر
```bash
npm install
npm run dev     # تطوير محلي
npm run build   # بناء الإنتاج
npm test        # اختبارات منطق الحلقات وفترات التبرع والهواتف
```
