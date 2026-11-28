// Procedural garment illustrations (SVG). These are illustrations, NOT photographs: vendors upload real photos.
const shapes: Record<string, (c: string, d: string) => string> = {
  tee: (c, d) => `<path d="M60 70 L95 55 Q120 75 145 55 L180 70 L200 110 L172 122 L172 215 L68 215 L68 122 L40 110 Z" fill="${c}"/><path d="M95 55 Q120 75 145 55" fill="none" stroke="${d}" stroke-width="4"/>`,
  shirt: (c, d) => `<path d="M58 68 L98 52 L120 78 L142 52 L182 68 L205 125 L176 135 L176 225 L64 225 L64 135 L35 125 Z" fill="${c}"/><path d="M98 52 L120 78 L142 52 M120 78 V225" stroke="${d}" stroke-width="3" fill="none"/>${[100, 130, 160, 190].map((y) => `<circle cx="120" cy="${y}" r="3" fill="${d}"/>`).join('')}`,
  dress: (c, d) => `<path d="M95 40 L145 40 L150 95 L185 230 L55 230 L90 95 Z" fill="${c}"/><path d="M90 95 H150" stroke="${d}" stroke-width="5"/><path d="M95 40 Q120 65 145 40" stroke="${d}" stroke-width="3" fill="none"/>`,
  jacket: (c, d) => `<path d="M55 65 L98 48 L120 70 L142 48 L185 65 L212 150 L182 158 L182 228 L58 228 L58 158 L28 150 Z" fill="${c}"/><path d="M120 70 V228" stroke="${d}" stroke-width="4"/><rect x="70" y="170" width="34" height="6" fill="${d}"/><rect x="136" y="170" width="34" height="6" fill="${d}"/>`,
  trousers: (c, d) => `<path d="M70 40 H170 L182 235 H128 L120 110 L112 235 H58 Z" fill="${c}"/><path d="M70 40 H170 V56 H70 Z" fill="${d}"/>`,
  shoes: (c, d) => `<path d="M30 170 Q30 120 80 118 L110 135 Q150 150 205 158 Q215 175 205 190 H35 Z" fill="${c}"/><path d="M30 190 H205 V202 H30 Z" fill="${d}"/><path d="M85 125 L100 145 M100 128 L115 148" stroke="${d}" stroke-width="3"/>`,
  bag: (c, d) => `<path d="M85 90 Q85 40 120 40 Q155 40 155 90" fill="none" stroke="${d}" stroke-width="8"/><rect x="55" y="88" width="130" height="125" rx="14" fill="${c}"/><rect x="105" y="130" width="30" height="14" rx="3" fill="${d}"/>`,
  scarf: (c, d) => `<path d="M60 60 Q120 20 180 60 L170 100 Q120 70 70 100 Z" fill="${c}"/><path d="M80 95 L100 225 H135 L120 85 Z" fill="${c}"/><path d="M80 95 L100 225 H135 L120 85" fill="none" stroke="${d}" stroke-width="3"/>`,
  kids: (c, d) => `<path d="M80 80 L102 70 Q120 85 138 70 L160 80 L178 110 L158 120 L158 190 L82 190 L82 120 L62 110 Z" fill="${c}"/><circle cx="120" cy="140" r="14" fill="${d}"/>`,
};
function shade(hex: string, f: number) {
  const n = parseInt(hex.replace('#', ''), 16); const ch = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  return '#' + [ch(n >> 16), ch((n >> 8) & 255), ch(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('');
}
export function artSvg(type: string, hex: string, view = 0) {
  const c = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#888888'; const d = shade(c, 0.7);
  const bgs = ['#efe8dc', '#e4dccd', '#f4efe6'];
  const body = (shapes[type] || shapes.tee)(c, d);
  const tr = view === 1 ? 'translate(240 0) scale(-1 1)' : view === 2 ? 'translate(24 24) scale(0.8)' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 280" role="img"><rect width="240" height="280" fill="${bgs[view % 3]}"/><ellipse cx="120" cy="252" rx="70" ry="8" fill="#0001"/><g transform="${tr}">${body}</g></svg>`;
}
export const artUrl = (type: string, hex: string, view = 0) => `/api/art?t=${type}&c=${encodeURIComponent(hex)}&v=${view}`;
