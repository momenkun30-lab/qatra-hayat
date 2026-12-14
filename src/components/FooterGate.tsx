'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import PortalGalaxy from './portal/PortalGalaxy';

/**
 * نهاية كل صفحة:
 * - الرئيسية: التذييل الكامل (التنبيه المهم، القوالب، الإطارات، بوابة السفر إلى المستقبل، تطوير الشركة، حقوق الملكية).
 * - بقية الصفحات (البحث، التسجيل، الإرشادات، التواصل، طلبات الدم...): محتوى الصفحة ثم بوابة السفر إلى المستقبل
 *   بنفس المشهد والخلفية.
 * - لوحة الإدارة: بلا بوابة.
 * الشريطان الثابتان (العلوي و FROM SD GENESIS) يظهران في كل الصفحات.
 */
export default function FooterGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === '/') return <>{children}</>;
  if (pathname.startsWith('/admin')) return null;
  return (
    <div className="container-qh qh-portal-section qh-portal-section--page">
      <PortalGalaxy />
    </div>
  );
}
