import { cookies } from 'next/headers';
import type { Locale } from './i18n.ts';
export async function getLocale(): Promise<Locale> { return (await cookies()).get('venora_locale')?.value === 'ar' ? 'ar' : 'en'; }
