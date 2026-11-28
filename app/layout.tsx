import './globals.css';
import type { Metadata } from 'next';
import { Shell } from '@/components/Shell';
import { getLocale } from '@/lib/locale';
export const metadata: Metadata = { title: 'VENORA | Fashion marketplace', description: 'Premium multi-vendor fashion marketplace', icons: { icon: '/icon.svg' } };
export const dynamic = 'force-dynamic';
export default async function Root({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (<html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'}><body className="bg-paper text-ink font-sans antialiased"><Shell locale={locale}>{children}</Shell><footer style={{textAlign:"center",padding:"14px 16px",fontSize:13,opacity:0.75}}><span dir="rtl" lang="ar">© احمد عصام محمد توفيق حسن</span></footer></body></html>);
}
