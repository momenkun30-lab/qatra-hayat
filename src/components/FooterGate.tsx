'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

/**
 * التذييل الكامل (التنبيه المهم، القوالب، الإطارات، بوابة الزمن، تطوير الشركة، حقوق الملكية)
 * يظهر في الصفحة الرئيسية فقط. بقية الصفحات تعرض محتواها وحده،
 * مع بقاء الشريطين الثابتين (العلوي و FROM SD GENESIS) في كل الصفحات.
 */
export default function FooterGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return pathname === '/' ? <>{children}</> : null;
}
