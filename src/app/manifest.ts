import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'قطرة حياة — QATRA HAYAT',
    short_name: 'قطرة حياة',
    description: 'ابحث عن متبرع بالدم في السودان أو سجّل كمتبرع',
    start_url: '/',
    display: 'standalone',
    dir: 'rtl',
    lang: 'ar',
    background_color: '#FAF8F7',
    theme_color: '#C81E3A',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
  };
}
