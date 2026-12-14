'use client';

import { useEffect } from 'react';
import { maybeSyncLocation } from '@/lib/locationSync';

/** يحدّث موقع المتبرع التقريبي في الخلفية — فقط لمن وافق، ولا يُظهر أي طلب إذن */
export default function LocationSync() {
  useEffect(() => {
    const t = window.setTimeout(() => void maybeSyncLocation(), 4000);
    return () => window.clearTimeout(t);
  }, []);
  return null;
}
