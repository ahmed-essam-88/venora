import { redirect } from 'next/navigation';
import { currentUser } from './session';
import { getLocale } from './locale';
import { t } from './i18n';
import { currency } from './shop';
export async function ctx() { const locale = await getLocale(); const user = await currentUser(); return { locale, d: t(locale), cur: await currency(), user }; }
export async function needUser(next: string) { const u = await currentUser(); if (!u) redirect('/login?next=' + encodeURIComponent(next)); return u; }
export async function needRole(role: 'admin' | 'vendor', next: string) { const u = await needUser(next); if (u.role !== role && !(role === 'vendor' && u.role === 'admin' && false)) redirect('/'); return u; }
