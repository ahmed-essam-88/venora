export type Locale = 'en' | 'ar';
export const dict = {
  en: { shop: 'Shop', men: 'Men', women: 'Women', children: 'Children', cart: 'Cart', wishlist: 'Wishlist', login: 'Sign in', register: 'Create account', logout: 'Sign out', orders: 'My orders', assistant: 'Style assistant', sell: 'Sell on VENORA', admin: 'Admin', vendor: 'My store',
    add: 'Add to bag', size: 'Size', color: 'Colour', out: 'Out of stock', left: 'left', checkout: 'Checkout', total: 'Total', subtotal: 'Subtotal', shipping: 'Shipping', discount: 'Discount', free: 'Free', search: 'Search products', sale: 'Sale', reviews: 'Reviews', material: 'Material', care: 'Care',
    heroTitle: 'Dress with intent.', heroSub: 'Brands and independent designers, one marketplace.', newIn: 'Latest arrivals', forYou: 'Picked for you', collections: 'Collections', email: 'Email', password: 'Password', name: 'Full name', empty: 'Nothing here yet.', demo: 'Demo mode: data resets and no real payment or shipping happens.' },
  ar: { shop: 'تسوق', men: 'رجالي', women: 'نسائي', children: 'أطفال', cart: 'السلة', wishlist: 'المفضلة', login: 'تسجيل الدخول', register: 'إنشاء حساب', logout: 'تسجيل الخروج', orders: 'طلباتي', assistant: 'مساعد الأناقة', sell: 'بع على فينورا', admin: 'الإدارة', vendor: 'متجري',
    add: 'أضف إلى الحقيبة', size: 'المقاس', color: 'اللون', out: 'نفد المخزون', left: 'متبقي', checkout: 'إتمام الشراء', total: 'الإجمالي', subtotal: 'المجموع الفرعي', shipping: 'الشحن', discount: 'الخصم', free: 'مجاني', search: 'ابحث عن منتجات', sale: 'تخفيضات', reviews: 'التقييمات', material: 'الخامة', care: 'العناية',
    heroTitle: 'ارتدِ بأسلوبك.', heroSub: 'علامات ومصممون مستقلون في سوق واحد.', newIn: 'وصل حديثاً', forYou: 'مختار لك', collections: 'المجموعات', email: 'البريد الإلكتروني', password: 'كلمة المرور', name: 'الاسم الكامل', empty: 'لا يوجد شيء بعد.', demo: 'وضع تجريبي: البيانات تُمسح ولا يوجد دفع أو شحن حقيقي.' },
} as const;
export type Dict = typeof dict.en;
export const t = (l: Locale) => dict[l] as Dict;
export function money(cents: number, cur: string, l: Locale = 'en') {
  return new Intl.NumberFormat(l === 'ar' ? 'ar-EG' : 'en-US', { style: 'currency', currency: cur, maximumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
}
