import '../globals.css';
import ClientLayout from '@/components/providers/ClientLayout';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { getProfile } from '@/lib/db/profile';
import { SITE_URL, createPersonStructuredData } from '@/lib/seo';
import StructuredData from '@/components/StructuredData';
import { htmlLang, ogLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { localeStaticParams, resolveLocale, type LangParams } from '@/lib/i18n/route';
import type { Metadata } from 'next';
import { ReactNode } from 'react';

export const generateStaticParams = localeStaticParams;

export async function generateMetadata({ params }: { params: LangParams }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const dict = getDictionary(locale);
  const profile = await getProfile().catch(() => null);
  const englishName = profile?.name ?? 'Samuel Toh';
  const chineseName = profile?.chinese_name ?? '杜得人';
  const title = dict.meta.homeTitle(englishName, chineseName);
  const description = dict.meta.homeDescription(englishName, chineseName);

  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    openGraph: {
      type: 'website',
      url: `${SITE_URL}/${locale}`,
      title,
      description,
      siteName: dict.siteName,
      images: [{ url: '/images/profile.jpg', width: 512, height: 512, alt: dict.siteName }],
      locale: ogLocale[locale],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/images/profile.jpg'],
    },
  };
}

export default async function RootLayout({ children, params }: { children: ReactNode; params: LangParams }) {
  const locale = await resolveLocale(params);
  const dict = getDictionary(locale);
  const profile = await getProfile().catch(() => null);
  const jsonLd = { '@context': 'https://schema.org', ...createPersonStructuredData(profile) };

  return (
    <html lang={htmlLang[locale]}>
      <body className="min-h-screen flex flex-col">
        <ClientLayout>
          <Header locale={locale} labels={dict.nav} />
          <main className="flex-1 container py-8">{children}</main>
          <Footer />
        </ClientLayout>
        <StructuredData data={jsonLd} />
      </body>
    </html>
  );
}
