import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Lock, Search, ShieldCheck } from 'lucide-react';
import DropMark from '@/components/DropMark';
import GoogleButton from '@/components/GoogleButton';
import SdGenesisStrip from '@/components/SdGenesisStrip';
import { currentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'التسجيل كمتبرع', robots: { index: false } };

const ERRORS: Record<string, string> = {
  banned: 'تم إيقاف هذا الحساب. إن كان ذلك خطأً فتواصل معنا.',
  AccessDenied: 'تعذّر تسجيل الدخول بهذا الحساب.',
  OAuthSignin: 'تعذّر الاتصال بـ Google، حاول مرة أخرى.',
  OAuthCallback: 'تعذّر إكمال تسجيل الدخول، حاول مرة أخرى.',
  Callback: 'تعذّر إكمال تسجيل الدخول، حاول مرة أخرى.',
  default: 'حدث خطأ أثناء تسجيل الدخول، حاول مرة أخرى.',
};

function safeNext(value: unknown): string {
  const v = typeof value === 'string' ? value : '';
  return v.startsWith('/') && !v.startsWith('//') ? v : '/register';
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; callbackUrl?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next ?? sp.callbackUrl);
  const user = await currentUser().catch(() => null);
  if (user) redirect(next);
  const error = sp.error ? ERRORS[sp.error] ?? ERRORS.default : '';

  return (
    <div className="container-qh py-12 sm:py-16">
      <div className="mx-auto max-w-md">
        <div className="text-center">
          <DropMark size={56} sunClassName="qh-sun-loop" className="mx-auto" />
          <h1 className="mt-5 text-[28px] font-bold">انضم لشبكة متبرعي قطرة حياة</h1>
          <p className="mt-2 text-[16px] leading-7 text-ink-soft">تسجيلك قد يساعد شخصاً في العثور على متبرع مناسب.</p>
        </div>

        <div className="card mt-8 p-6">
          {error && (
            <p role="alert" className="mb-4 rounded-xl bg-brand-blush px-4 py-3 text-[15px] text-brand-deep">
              {error}
            </p>
          )}
          <GoogleButton next={next} />
          <ul className="mt-6 grid gap-3 text-[15px] leading-6 text-ink-soft">
            <li className="flex gap-2.5">
              <Lock size={18} className="mt-0.5 shrink-0 text-nile" aria-hidden />
              نستخدم حساب Google للتحقق من هويتك فقط، ولا نصل إلى بريدك أو ملفاتك.
            </li>
            <li className="flex gap-2.5">
              <ShieldCheck size={18} className="mt-0.5 shrink-0 text-nile" aria-hidden />
              بياناتك تحت سيطرتك، ويمكنك تعديلها أو حذفها في أي وقت.
            </li>
          </ul>
        </div>

        <div className="mt-6 rounded-card bg-mist p-4 text-center text-[15px] text-ink-soft">
          تبحث عن متبرع؟ لا تحتاج إلى حساب.
          <Link href="/search" className="ms-1 inline-flex items-center gap-1 font-semibold text-brand hover:underline">
            <Search size={15} aria-hidden />
            ابحث مباشرة
          </Link>
        </div>
      </div>
      <SdGenesisStrip />
    </div>
  );
}
