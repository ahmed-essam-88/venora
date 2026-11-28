// Scans dependencies and source for paid/prohibited services and lists every external URL the code references.
import fs from 'node:fs'; import path from 'node:path';
const root = process.cwd(); const files = [];
(function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { if (['node_modules', '.next', '.git', 'backups', 'data'].includes(f.name)) continue; const p = path.join(d, f.name); f.isDirectory() ? walk(p) : /\.(ts|tsx|mjs|js|css|json|md|sql|yml)$/.test(f.name) && !/package-lock|audit-free/.test(f.name) && files.push(p); } })(root);
const banned = ['firebase', 'firestore', 'supabase', 'openai', 'anthropic', 'gemini', 'stripe', 'paypal', 'twilio', 'sendgrid', 'mailgun', 'cloudinary', 'algolia', 'mapbox', 'googleapis.com/maps', 'aws-sdk', 'vercel/postgres', 'vercel/blob'];
let bad = 0; const urls = new Map();
for (const f of files) {
  const t = fs.readFileSync(f, 'utf8'); const rel = path.relative(root, f);
  if (!/^(docs|README|FREE_SERVICES|LOCAL_SETUP)/.test(rel) && !rel.endsWith('.md')) for (const b of banned) if (t.toLowerCase().includes(b)) { console.log(`PROHIBITED ${b} in ${rel}`); bad++; }
  for (const m of t.matchAll(/https?:\/\/[a-z0-9.-]+\.[a-z]{2,}[^\s'"`)<>]*/gi)) { if (/w3\.org/.test(m[0])) continue; const u = new URL(m[0].replace(/[.,;]+$/, '')).origin; if (!urls.has(u)) urls.set(u, new Set()); urls.get(u).add(rel); }
}
const deps = JSON.parse(fs.readFileSync('package.json', 'utf8')); console.log('dependencies:', Object.keys({ ...deps.dependencies, ...deps.devDependencies }).join(', '));
console.log('\nExternal origins referenced in source/docs:'); for (const [u, f] of urls) console.log(' ', u, '<-', [...f].slice(0, 3).join(', '));
console.log(bad ? `\nFAILED: ${bad} prohibited reference(s)` : '\nPASS: no paid/prohibited service references in code'); process.exit(bad ? 1 : 0);
