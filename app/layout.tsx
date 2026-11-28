import './globals.css';
import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { getLocale } from '@/lib/locale';
export const metadata: Metadata = { title: 'VENORA | Fashion marketplace', description: 'Premium multi-vendor fashion marketplace', icons: { icon: '/icon.svg' } };
export const dynamic = 'force-dynamic';
export default async function Root({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (<html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'}><body className="bg-paper text-ink font-sans antialiased"><Shell locale={locale}>{children}</Shell></body></html>);
}
