import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Ambulance, ArrowLeft, ExternalLink, Globe, Headset, Mail, MessageCircle } from 'lucide-react';
import InfoTemplate from '@/components/info/InfoTemplate';
import { SD_GENESIS_URL } from '@/lib/constants';

export const metadata: Metadata = { title: 'التواصل والدعم', description: 'تواصل مع فريق قطرة حياة للدعم أو الإبلاغ عن مشكلة.' };

export default function ContactPage() {
  const email = process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? 'sdgenesis1@gmail.com';
  const whatsapp = (process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP ?? '').replace(/[^\d]/g, '');

  return (
    <InfoTemplate
      tone="contact"
      icon={<Headset size={28} aria-hidden />}
      title="التواصل والدعم"
      lead={<p className="qh-tpl__lead-text">لأي مشكلة في حسابك، أو بيانات خاطئة، أو اقتراح لتطوير المنصة، نحن هنا.</p>}
    >
      <div className="qh-tpl__contacts">
        <ContactCard
          href={`mailto:${email}`}
          kind="mail"
          icon={<Mail size={24} aria-hidden />}
          title="البريد الإلكتروني"
          value={email}
          action="أرسل رسالة"
        />
        {whatsapp && (
          <ContactCard
            href={`https://wa.me/${whatsapp}`}
            external
            kind="whatsapp"
            icon={<MessageCircle size={24} aria-hidden />}
            title="واتساب الدعم"
            value={`+${whatsapp}`}
            action="افتح المحادثة"
          />
        )}
        {/* الموقع الرسمي للشركة المطورة — نفس الرابط المستخدم في بوابة الزمن */}
        <ContactCard
          href={SD_GENESIS_URL}
          external
          kind="site"
          icon={<Globe size={24} aria-hidden />}
          title={
            <>
              الموقع الرسمي لشركة <span className="ltr inline-block whitespace-nowrap">SD GENESIS</span>
            </>
          }
          value={SD_GENESIS_URL.replace(/^https:\/\/|\/$/g, '')}
          action="زيارة الموقع"
        />
      </div>

      <aside className="qh-tpl__alert">
        <Ambulance size={26} className="qh-tpl__alerticon" aria-hidden />
        <p>
          <b>في الحالات الطارئة</b> توجّه فوراً لأقرب مستشفى أو بنك دم. فريق الدعم لا يستطيع توفير الدم، والمنصة وسيلة تواصل مع المتبرعين فقط.
        </p>
      </aside>
    </InfoTemplate>
  );
}

const ACTION_TONE = { mail: 'sdg-groove--gold', whatsapp: 'sdg-groove--emerald', site: 'sdg-groove--silver' } as const;

function ContactCard({
  href,
  external,
  kind,
  icon,
  title,
  value,
  action,
}: {
  href: string;
  external?: boolean;
  kind: keyof typeof ACTION_TONE;
  icon: ReactNode;
  title: ReactNode;
  value: string;
  action: string;
}) {
  return (
    <a
      href={href}
      className={`qh-contact qh-contact--${kind}`}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      <span className="qh-contact__icon">{icon}</span>
      <span className="qh-contact__text">
        <span className="qh-contact__title">{title}</span>
        <span className="qh-contact__value ltr">{value}</span>
      </span>
      {/* البطاقة كلها رابط؛ هذا شكل الزر فقط حتى لا يتداخل عنصران تفاعليان */}
      <span className={`sdg-groove ${ACTION_TONE[kind]} qh-contact__btn`}>
        {action}
        {external ? <ExternalLink size={16} aria-hidden /> : <ArrowLeft size={16} aria-hidden />}
      </span>
    </a>
  );
}
