import type { Metadata } from 'next';
import { Ambulance, ExternalLink, Globe, Mail, MessageCircle } from 'lucide-react';
import { SD_GENESIS_URL } from '@/lib/constants';

export const metadata: Metadata = { title: 'التواصل والدعم', description: 'تواصل مع فريق قطرة حياة للدعم أو الإبلاغ عن مشكلة.' };

export default function ContactPage() {
  const email = process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? 'sdgenesis1@gmail.com';
  const whatsapp = (process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP ?? '').replace(/[^\d]/g, '');

  return (
    <div className="container-qh py-12 sm:py-16">
      <div className="mx-auto max-w-xl">
        <h1 className="text-[32px] font-bold">التواصل والدعم</h1>
        <p className="mt-3 text-[17px] leading-8 text-ink-soft">
          لأي مشكلة في حسابك، أو بيانات خاطئة، أو اقتراح لتطوير المنصة، نحن هنا.
        </p>

        <div className="mt-8 grid gap-3">
          <a href={`mailto:${email}`} className="card flex items-center gap-4 p-5 transition-colors hover:border-brand/30">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-blush text-brand">
              <Mail size={22} aria-hidden />
            </span>
            <span>
              <span className="block font-bold">البريد الإلكتروني</span>
              <span className="ltr block text-[15px] text-ink-soft">{email}</span>
            </span>
          </a>
          {whatsapp && (
            <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="card flex items-center gap-4 p-5 transition-colors hover:border-ok/30">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ok-soft text-ok">
                <MessageCircle size={22} aria-hidden />
              </span>
              <span>
                <span className="block font-bold">واتساب الدعم</span>
                <span className="ltr block text-[15px] text-ink-soft">+{whatsapp}</span>
              </span>
            </a>
          )}
          {/* الموقع الرسمي للشركة المطورة — نفس الرابط المستخدم في بوابة الزمن */}
          <a href={SD_GENESIS_URL} target="_blank" rel="noopener" className="card qh-company-link flex items-center gap-4 p-5">
            <span className="qh-company-link__icon">
              <Globe size={22} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">الموقع الرسمي لشركة <span className="ltr inline-block whitespace-nowrap">SD GENESIS</span></span>
              <span className="ltr block truncate text-[15px] text-ink-soft">{SD_GENESIS_URL.replace(/^https:\/\/|\/$/g, '')}</span>
            </span>
            <ExternalLink size={18} aria-hidden className="shrink-0 text-ink-soft" />
          </a>
        </div>

        <aside className="mt-8 flex gap-3 rounded-card border border-brand/15 bg-brand-blush/60 p-5 text-[16px] leading-8">
          <Ambulance size={24} className="mt-1 shrink-0 text-brand" aria-hidden />
          <p>
            <b>في الحالات الطارئة</b> توجّه فوراً لأقرب مستشفى أو بنك دم. فريق الدعم لا يستطيع توفير الدم، والمنصة وسيلة تواصل مع المتبرعين فقط.
          </p>
        </aside>
      </div>
    </div>
  );
}
