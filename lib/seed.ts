import { all, get, run, tx, setSetting, audit } from './db.ts';
import { hashPassword } from './auth.ts';
import { artUrl } from './art.ts';

const cats: [string, string, string, string, string][] = [
  ['men-clothing', 'Men · Clothing', 'رجالي · ملابس', 'men', 'clothing'], ['men-shoes', 'Men · Shoes', 'رجالي · أحذية', 'men', 'shoes'], ['men-accessories', 'Men · Accessories', 'رجالي · إكسسوارات', 'men', 'accessories'],
  ['women-clothing', 'Women · Clothing', 'نسائي · ملابس', 'women', 'clothing'], ['women-shoes', 'Women · Shoes', 'نسائي · أحذية', 'women', 'shoes'], ['women-accessories', 'Women · Accessories', 'نسائي · إكسسوارات', 'women', 'accessories'],
  ['children-clothing', 'Children · Clothing', 'أطفال · ملابس', 'children', 'clothing'], ['children-shoes', 'Children · Shoes', 'أطفال · أحذية', 'children', 'shoes'],
  ['collection-winter', 'Winter Edit', 'مجموعة الشتاء', 'all', 'collection'],
];
const C = { black: '#1a1a1a', white: '#f3f1ec', navy: '#1f2f4d', beige: '#cdb99a', olive: '#5d6a43', red: '#a6372b', grey: '#8b8d90', brown: '#6b4a32', pink: '#d9a3a8', blue: '#3f6fa8', camel: '#b98b55', mustard: '#c9a227' };
// [vendor, cat, slug, title_en, title_ar, brand, art, price(EGP), sale|null, material, care, colors[], sizes[], collection]
const P: any[] = [
  [0, 'men-clothing', 'oxford-shirt', 'Oxford Button-Down Shirt', 'قميص أكسفورد', 'Nile & Co', 'shirt', 890, null, '100% cotton oxford', 'Machine wash 30°C, iron medium', ['white', 'blue', 'navy'], ['S', 'M', 'L', 'XL'], null],
  [0, 'men-clothing', 'heavy-tee', 'Heavyweight Cotton Tee', 'تيشيرت قطن ثقيل', 'Nile & Co', 'tee', 420, 340, '240gsm combed cotton', 'Machine wash cold, do not tumble dry', ['black', 'white', 'olive'], ['S', 'M', 'L', 'XL'], null],
  [0, 'men-clothing', 'wool-overcoat', 'Wool Blend Overcoat', 'معطف صوف', 'Nile & Co', 'jacket', 3900, 3200, '70% wool, 30% polyester', 'Dry clean only', ['camel', 'black', 'navy'], ['M', 'L', 'XL'], 'winter'],
  [0, 'men-clothing', 'chino-trousers', 'Straight Chino Trousers', 'بنطلون تشينو', 'Nile & Co', 'trousers', 1190, null, 'Cotton twill with 2% elastane', 'Machine wash 30°C', ['beige', 'navy', 'olive'], ['30', '32', '34', '36'], null],
  [0, 'men-shoes', 'leather-sneakers', 'Minimal Leather Sneakers', 'كوتشي جلد بسيط', 'Nile & Co', 'shoes', 2100, 1750, 'Full-grain leather upper, rubber sole', 'Wipe clean, leather conditioner monthly', ['white', 'black'], ['41', '42', '43', '44'], null],
  [0, 'men-accessories', 'leather-belt', 'Leather Belt', 'حزام جلد', 'Nile & Co', 'bag', 650, null, 'Vegetable-tanned leather', 'Keep dry, condition occasionally', ['brown', 'black'], ['M', 'L'], null],
  [1, 'women-clothing', 'linen-dress', 'Linen Midi Dress', 'فستان كتان ميدي', 'Atelier Zein', 'dress', 1650, null, '100% European linen', 'Machine wash 30°C, line dry', ['beige', 'olive', 'pink'], ['XS', 'S', 'M', 'L'], null],
  [1, 'women-clothing', 'satin-evening-dress', 'Satin Evening Dress', 'فستان سهرة ساتان', 'Atelier Zein', 'dress', 3200, 2600, 'Polyester satin, lined', 'Hand wash cold', ['red', 'black', 'navy'], ['XS', 'S', 'M', 'L'], null],
  [1, 'women-clothing', 'tailored-blazer', 'Tailored Blazer', 'بليزر مفصل', 'Atelier Zein', 'jacket', 2450, null, 'Viscose blend', 'Dry clean recommended', ['black', 'beige', 'grey'], ['XS', 'S', 'M', 'L'], null],
  [1, 'women-clothing', 'wide-trousers', 'Wide-Leg Trousers', 'بنطلون واسع', 'Atelier Zein', 'trousers', 1350, 990, 'Crepe, partially recycled polyester', 'Machine wash 30°C', ['black', 'camel', 'white'], ['XS', 'S', 'M', 'L'], null],
  [1, 'women-clothing', 'knit-hoodie', 'Soft Knit Hoodie', 'هودي تريكو', 'Atelier Zein', 'jacket', 1450, null, 'Cotton-wool knit', 'Hand wash cold, dry flat', ['grey', 'pink', 'navy'], ['S', 'M', 'L'], 'winter'],
  [1, 'women-shoes', 'block-heels', 'Block-Heel Sandals', 'صندل كعب عريض', 'Atelier Zein', 'shoes', 1850, null, 'Leather, 6cm heel', 'Wipe clean', ['black', 'camel', 'red'], ['36', '37', '38', '39', '40'], null],
  [1, 'women-shoes', 'canvas-sneakers', 'Canvas Sneakers', 'كوتشي قماش', 'Atelier Zein', 'shoes', 980, 790, 'Cotton canvas, rubber sole', 'Hand wash', ['white', 'pink', 'navy'], ['36', '37', '38', '39', '40'], null],
  [1, 'women-accessories', 'tote-bag', 'Everyday Leather Tote', 'شنطة جلد يومية', 'Atelier Zein', 'bag', 2750, null, 'Pebbled leather', 'Wipe with damp cloth', ['camel', 'black', 'brown'], ['One size'], null],
  [1, 'women-accessories', 'silk-scarf', 'Printed Silk Scarf', 'وشاح حرير', 'Atelier Zein', 'scarf', 780, 620, '100% silk', 'Dry clean only', ['red', 'mustard', 'blue'], ['One size'], null],
  [2, 'children-clothing', 'kids-hoodie', 'Kids Fleece Hoodie', 'هودي أطفال', 'Little Delta', 'kids', 690, null, 'Brushed cotton fleece', 'Machine wash 30°C', ['blue', 'red', 'mustard'], ['4Y', '6Y', '8Y', '10Y'], null],
  [2, 'children-clothing', 'kids-tee', 'Organic Cotton Kids Tee', 'تيشيرت أطفال قطن', 'Little Delta', 'kids', 290, 230, 'GOTS-certified organic cotton', 'Machine wash 40°C', ['white', 'pink', 'green'.replace('green', 'olive')], ['4Y', '6Y', '8Y', '10Y'], null],
  [2, 'children-shoes', 'kids-sneakers', 'Easy-Fasten Kids Sneakers', 'كوتشي أطفال', 'Little Delta', 'shoes', 890, null, 'Textile upper, velcro strap', 'Hand wash', ['navy', 'pink', 'red'], ['28', '30', '32', '34'], null],
  [2, 'children-clothing', 'kids-winter-jacket', 'Padded Kids Jacket', 'جاكيت أطفال مبطن', 'Little Delta', 'jacket', 1250, 990, 'Recycled polyester fill', 'Machine wash 30°C', ['navy', 'mustard', 'red'], ['4Y', '6Y', '8Y', '10Y'], 'winter'],
];

export async function seedCatalog() {
  await tx(async () => {
    if (!await get('SELECT 1 FROM settings WHERE key=?', 'currency')) {
      for (const [k, v] of Object.entries({ currency: 'EGP', commission_pct: '10', shipping_flat_cents: '6000', free_shipping_over_cents: '300000', cod_enabled: '1', bank_enabled: '1',
        business_name: 'VENORA', business_details: 'Set your legal name, tax ID and address in Admin > Settings', bank_instructions: 'Set your bank name, account holder and IBAN in Admin > Settings. Customers submit their transfer reference; you verify it manually.' })) await setSetting(k, v);
    }
    for (const c of cats) await run('INSERT INTO categories(slug,name_en,name_ar,audience,kind) VALUES (?,?,?,?,?) ON CONFLICT DO NOTHING', ...c);
    await run(`INSERT INTO discounts(code,kind,value,min_subtotal_cents) VALUES ('WELCOME10','percent',10,0) ON CONFLICT DO NOTHING`);
    await run(`INSERT INTO discounts(code,kind,value,min_subtotal_cents) VALUES ('SAVE200','fixed',20000,100000) ON CONFLICT DO NOTHING`);
  });
}

/** Demo vendors + products. Demo accounts get a published password only in demo mode. */
export async function seedDemo(opts: { demoPassword: string }) {
  await seedCatalog();
  if (await get('SELECT 1 FROM products LIMIT 1')) return { skipped: true };
  const pw = await hashPassword(opts.demoPassword);
  const vendors = [['nile-and-co', 'Nile & Co', 'Heritage menswear, cut in Cairo.', 'vendor1@venora.demo'], ['atelier-zein', 'Atelier Zein', 'Contemporary womenswear and accessories.', 'vendor2@venora.demo'], ['little-delta', 'Little Delta', 'Durable, soft kidswear.', 'vendor3@venora.demo']];
  const vids: number[] = [];
  await tx(async () => {
    for (const [i, [slug, name, desc, email]] of vendors.entries()) {
      const u = await run(`INSERT INTO users(email,name,password_hash,role) VALUES (?,?,?,'vendor')`, email, name + ' (demo)', pw);
      const v = await run(`INSERT INTO vendors(user_id,slug,store_name,description,status,verification_info) VALUES (?,?,?,?,'verified','Demo seed vendor. Not a real business.')`, u.lastInsertRowid, slug, name, desc);
      vids.push(Number(v.lastInsertRowid)); void i;
    }
    await run(`INSERT INTO users(email,name,password_hash,role) VALUES ('customer@venora.demo','Demo Customer',?,'customer')`, pw);
    for (const [vi, cat, slug, en, ar, brand, art, price, sale, mat, care, colors, sizes, coll] of P) {
      const cid = (await get<any>('SELECT id FROM categories WHERE slug=?', cat)).id;
      const desc = `${en}. ${mat}. Designed by ${brand}.`;
      const pr = await run(`INSERT INTO products(vendor_id,category_id,slug,title_en,title_ar,description_en,description_ar,brand,material,care,price_cents,sale_price_cents,collection,status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'published')`,
        vids[vi], cid, slug, en, ar, desc, ar + '. ' + brand, brand, mat, care, price * 100, sale ? sale * 100 : null, coll);
      const pid = Number(pr.lastInsertRowid);
      for (const v of [0, 1, 2]) await run('INSERT INTO product_images(product_id,url,alt,position) VALUES (?,?,?,?)', pid, artUrl(art, (C as any)[colors[0]], v), en + ' illustration ' + (v + 1), v);
      for (const col of colors) for (const sz of sizes) {
        const stock = ((slug.length * 7 + sz.length * 3 + col.length) % 9) + 2;
        await run('INSERT INTO variants(product_id,sku,size,color,color_hex,stock) VALUES (?,?,?,?,?,?)', pid, `${slug.toUpperCase().slice(0, 8)}-${col.slice(0, 3).toUpperCase()}-${sz}`, sz, col[0].toUpperCase() + col.slice(1), (C as any)[col], stock);
      }
    }
    await audit(null, 'seed.demo', 'system', null, 'demo catalog');
  });
  return { skipped: false, products: (await all('SELECT 1 FROM products')).length };
}
