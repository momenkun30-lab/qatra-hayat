import Link from 'next/link';
import type { ReactNode } from 'react';

export type InfoTone = 'med' | 'about' | 'contact';

const PAGES: { href: string; label: string; tone: InfoTone }[] = [
  { href: '/guidelines', label: 'الإرشادات الطبية', tone: 'med' },
  { href: '/about', label: 'عن المنصة', tone: 'about' },
  { href: '/contact', label: 'التواصل والدعم', tone: 'contact' },
];

/**
 * قالب موحّد لصفحات المعلومات الثلاث: إطار معدني محفور (ذهبي · فضي · زمردي)، خلفية داكنة بإضاءة محيطية،
 * وعنوان كبير. لكل صفحة لمسة لونية خاصة (tone) حتى يميّز الزائر بينها:
 *  med = زمردي للإرشادات الطبية · about = ذهبي لعن المنصة · contact = فضي لـ SD GENESIS والتواصل.
 */
export default function InfoTemplate({
  tone,
  icon,
  title,
  lead,
  children,
}: {
  tone: InfoTone;
  icon: ReactNode;
  title: string;
  lead?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="container-qh py-10 sm:py-14">
      {/* تنقل سريع بين القوالب الثلاثة */}
      <nav aria-label="صفحات المعلومات" className="qh-tplnav">
        {PAGES.map((p) => (
          <Link
            key={p.href}
            href={p.href}
            className={`qh-tplnav__link qh-tplnav__link--${p.tone}`}
            aria-current={p.tone === tone ? 'page' : undefined}
          >
            {p.label}
          </Link>
        ))}
      </nav>

      <section className={`qh-tpl qh-tpl--${tone}`} aria-labelledby="qh-tpl-title">
        <div className="qh-tpl__inner">
          <span aria-hidden className="qh-tpl__glow" />
          <header className="qh-tpl__head">
            <span className="qh-tpl__badge">{icon}</span>
            <h1 id="qh-tpl-title" className="qh-tpl__title">
              {title}
            </h1>
            {lead && <div className="qh-tpl__lead">{lead}</div>}
          </header>
          <div className="qh-tpl__body">{children}</div>
        </div>
      </section>
    </div>
  );
}

/** عنوان فرعي داخل القالب مع أيقونة */
export function TplHeading({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <h2 className="qh-tpl__h2">
      <span className="qh-tpl__h2icon">{icon}</span>
      {children}
    </h2>
  );
}
