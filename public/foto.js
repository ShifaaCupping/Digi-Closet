// Foto's: verkleinen, achtergrond weghalen, bijsnijden, kleur meten en als WebP bewaren. Alles op het toestel.
const MAX = 900;
async function teken(f) {
  const u = URL.createObjectURL(f), im = new Image(); im.src = u;
  try { await im.decode(); } finally { URL.revokeObjectURL(u); }
  const s = Math.min(1, MAX / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(im.naturalWidth * s)); c.height = Math.max(1, Math.round(im.naturalHeight * s));
  c.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0, c.width, c.height); return c;
}
/**
 * Maakt een egale achtergrond doorzichtig (vult vanaf de randen). Geeft false als de achtergrond te druk is.
 * Dit is de plek om later een AI-model of API aan te sluiten: zelfde invoer, zelfde uitvoer.
 */
export function verwijderAchtergrond(d, w, h) {
  const N = w * h, rand = [];
  for (let i = 0; i < w; i += 4) rand.push(i, (h - 1) * w + i); for (let j = 0; j < h; j += 4) rand.push(j * w, j * w + w - 1);
  const m = [0, 1, 2].map(k => { const a = rand.map(p => d[p * 4 + k]).sort((a, b) => a - b); return a[a.length >> 1]; });
  const af = p => Math.max(Math.abs(d[p * 4] - m[0]), Math.abs(d[p * 4 + 1] - m[1]), Math.abs(d[p * 4 + 2] - m[2]));
  const wit = Math.min(...m) > 249, tol = wit ? 4 : 20, ruim = wit ? 4 : 36;
  const stap = (p, q) => Math.max(Math.abs(d[p * 4] - d[q * 4]), Math.abs(d[p * 4 + 1] - d[q * 4 + 1]), Math.abs(d[p * 4 + 2] - d[q * 4 + 2]));
  if (rand.filter(p => af(p) < 30).length / rand.length < .82) return false;
  const bg = new Uint8Array(N), q = []; for (const p of rand) if (!bg[p] && af(p) <= ruim) { bg[p] = 1; q.push(p); }
  while (q.length) { const p = q.pop(), X = p % w; for (const r of [X ? p - 1 : -1, X < w - 1 ? p + 1 : -1, p - w, p + w]) if (r >= 0 && r < N && !bg[r]) { const a = af(r); if (a <= tol || (a <= ruim && stap(p, r) <= 3)) { bg[r] = 1; q.push(r); } } }
  let k = 0; for (let p = 0; p < N; p++) k += bg[p]; if (k < N * .08 || k > N * .95) return false;
  for (let p = 0; p < N; p++) { if (bg[p]) d[p * 4 + 3] = 0; else { const b = (bg[p - 1] || 0) + (bg[p + 1] || 0) + (bg[p - w] || 0) + (bg[p + w] || 0); if (b) d[p * 4 + 3] = b > 1 ? 0 : 120; } }
  return true;
}
const naarBlob = (c, type, q) => new Promise((r, j) => c.toBlob(b => b ? r(b) : j(new Error('foto')), type, q));
/** WebP waar het kan. Browsers zonder WebP-schrijver geven PNG terug; dan is JPEG kleiner als er geen doorzicht is. */
async function comprimeer(c, doorzicht) { const b = await naarBlob(c, 'image/webp', .86); return b.type === 'image/webp' || doorzicht ? b : naarBlob(c, 'image/jpeg', .86); }
/** @returns {{blob:Blob, hex:string, schoon:boolean, vorm:number}} vorm = hoogte / breedte */
export async function verwerk(f) {
  const c = await teken(f), w = c.width, h = c.height, x = c.getContext('2d'), D = x.getImageData(0, 0, w, h), d = D.data, N = w * h;
  let alfa = 0; for (let i = 3; i < d.length; i += 40) if (d[i] < 200) alfa++;
  const schoon = alfa > N / 10 * .03 || verwijderAchtergrond(d, w, h); if (schoon) x.putImageData(D, 0, 0);
  let a = w, b = h, e = 0, g = 0; const ks = [[], [], []];
  for (let p = 0; p < N; p++) if (d[p * 4 + 3] > 200) { const X = p % w, Y = p / w | 0; if (X < a) a = X; if (X > e) e = X; if (Y < b) b = Y; if (Y > g) g = Y;
    if (p % 7 === 0 && (schoon || (X > w * .3 && X < w * .7 && Y > h * .3 && Y < h * .7))) for (let k = 0; k < 3; k++) ks[k].push(d[p * 4 + k]); }
  if (e <= a || !ks[0].length) throw new Error('leeg');
  const o = document.createElement('canvas'); o.width = e - a + 1; o.height = g - b + 1; o.getContext('2d').drawImage(c, a, b, o.width, o.height, 0, 0, o.width, o.height);
  const hex = '#' + ks.map(l => l.sort((a, b) => a - b)[l.length >> 1].toString(16).padStart(2, '0')).join('');
  return { hex, schoon, vorm: o.height / o.width, blob: await comprimeer(o, schoon) };
}
/** Eerste gok op soort, uit de verhouding van het vrijstaande stuk. */
export const gokSoort = r => !r.schoon ? 'Shirts' : r.vorm > 1.55 ? 'Broeken' : r.vorm < .72 ? 'Schoenen' : 'Shirts';
