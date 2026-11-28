import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { api, requireRole, HttpError } from '@/lib/session';
import { DATA_DIR } from '@/lib/db';
const TYPES: Record<string, { ext: string; magic: number[] }> = { 'image/jpeg': { ext: 'jpg', magic: [0xff, 0xd8, 0xff] }, 'image/png': { ext: 'png', magic: [0x89, 0x50, 0x4e, 0x47] }, 'image/webp': { ext: 'webp', magic: [0x52, 0x49, 0x46, 0x46] } };
export const POST = api(async (req) => {
  await requireRole('vendor', 'admin');
  const f = (await req.formData()).get('file');
  if (!(f instanceof File)) throw new HttpError(400, 'No file');
  const t = TYPES[f.type]; if (!t) throw new HttpError(400, 'Only JPEG, PNG or WebP images');
  if (f.size > 3 * 1024 * 1024) throw new HttpError(400, 'Max 3 MB');
  const buf = Buffer.from(await f.arrayBuffer());
  if (!t.magic.every((b, i) => buf[i] === b)) throw new HttpError(400, 'File content does not match its type');
  const name = crypto.randomBytes(12).toString('hex') + '.' + t.ext;
  const dir = path.join(DATA_DIR, 'uploads'); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, name), buf);
  return { url: '/api/uploads/' + name };
});
