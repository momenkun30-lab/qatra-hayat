import type { Metadata, Viewport } from 'next';
import { Cinzel, IBM_Plex_Sans_Arabic, Inter, Noto_Naskh_Arabic } from 'next/font/google';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FooterGate from '@/components/FooterGate';
import RouteScrollTop from '@/components/RouteScrollTop';
import ServiceWorker from '@/components/ServiceWorker';
import LocationSync from '@/components/LocationSync';
import SdGenesisStrip from '@/components/SdGenesisStrip';
import { SITE_URL } from '@/lib/site';
import './globals.css';

const plex = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '600', '700'],
  display: 'swap',
  variable: '--font-plex',
});

// خط عريض جداً لعبارة FROM SD GENESIS فقط؛ لا يُحمَّل مسبقاً في كل الصفحات
const brand = Inter({
  subsets: ['latin'],
  weight: ['900'],
  display: 'swap',
  preload: false,
  variable: '--font-brand',
});

// خط نسخي واضح لقسم الدعاء فقط؛ لا يُحمَّل مسبقاً حتى لا يبطئ بقية الصفحات
const naskh = Noto_Naskh_Arabic({
  subsets: ['arabic'],
  weight: ['500', '600'],
  display: 'swap',
  preload: false,
  variable: '--font-naskh',
});

// خط إنجليزي أنيق قريب من حروف GENESIS في الشعار، لعبارة «Wherever You Find SD» فقط
const elegant = Cinzel({
  subsets: ['latin'],
  weight: ['600', '700'],
  display: 'swap',
  preload: false,
  variable: '--font-elegant',
});

const siteUrl = SITE_URL;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'قطرة حياة | ابحث عن متبرع بالدم في السودان', template: '%s | قطرة حياة' },
  description:
    'قطرة حياة منصة مجانية تربط من يحتاج إلى الدم بمتبرعين متطوعين في كل ولايات السودان. ابحث بالولاية وفصيلة الدم دون تسجيل.',
  applicationName: 'قطرة حياة',
  keywords: ['تبرع بالدم', 'متبرع بالدم', 'السودان', 'فصيلة دم', 'قطرة حياة', 'blood donor Sudan'],
  openGraph: {
    type: 'website',
    locale: 'ar_SD',
    siteName: 'قطرة حياة',
    title: 'قطرة حياة — قد تكون قطرة دم منك بداية حياة جديدة',
    description: 'ابحث عن متبرع بالدم في ولايتك خلال ثوانٍ، أو سجّل لتكون سبباً في إنقاذ حياة.',
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#C81E3A',
  width: 'device-width',
  initialScale: 1,
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'قطرة حياة',
  alternateName: 'QATRA HAYAT',
  url: siteUrl,
  description: 'منصة للربط بين المتبرعين بالدم والمحتاجين إليه',
  parentOrganization: { '@type': 'Organization', name: 'SD Genesis for Modern Technology Co. Ltd' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" data-scroll-behavior="smooth" className={`${plex.variable} ${brand.variable} ${naskh.variable} ${elegant.variable}`}>
      <body className="min-h-dvh font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[200] focus:rounded-xl focus:bg-white focus:px-4 focus:py-2">
          انتقل إلى المحتوى
        </a>
        <RouteScrollTop />
        <Header />
        <main id="main">{children}</main>
        <FooterGate>
          <Footer />
        </FooterGate>
        <SdGenesisStrip />
        <ServiceWorker />
        <LocationSync />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </body>
    </html>
  );
}
