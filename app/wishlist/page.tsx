import { all } from '@/lib/db';
import { ctx, needUser } from '@/lib/page';
import { ProductCard } from '@/components/ProductCard';
export default async function Wishlist() {
  const u = await needUser('/wishlist'); const { locale, d, cur } = await ctx();
  const rows = await all<any>(`SELECT p.*, (SELECT url FROM product_images WHERE product_id=p.id ORDER BY position LIMIT 1) image FROM wishlist w JOIN products p ON p.id=w.product_id WHERE w.user_id=?`, u.id);
  return (<div><h1 className="h-serif text-4xl mb-6">{d.wishlist}</h1>{rows.length ? <div className="grid grid-cols-2 md:grid-cols-4 gap-5">{rows.map((p) => <ProductCard key={p.id} p={p} locale={locale} cur={cur} saved />)}</div> : <p>{d.empty}</p>}</div>);
}
