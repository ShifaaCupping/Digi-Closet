// De stylist: rekent met kleur (LAB), netheid, warmte en weer. Draait volledig op het toestel.
import { SLOT } from './data.js';
const memo = new Map();
export function lab(hex) {
  if (memo.has(hex)) return memo.get(hex);
  const c = [1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16) / 255).map(u => u > .04045 ? ((u + .055) / 1.055) ** 2.4 : u / 12.92);
  const f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const x = f((.4124 * c[0] + .3576 * c[1] + .1805 * c[2]) / .95047), y = f(.2126 * c[0] + .7152 * c[1] + .0722 * c[2]), z = f((.0193 * c[0] + .1192 * c[1] + .9505 * c[2]) / 1.08883);
  const L = 116 * y - 16, a = 500 * (x - y), b = 200 * (y - z), r = { L, a, b, C: Math.hypot(a, b), h: (Math.atan2(b, a) * 180 / Math.PI + 360) % 360 };
  memo.set(hex, r); return r;
}
export const dE = (p, q) => { const a = lab(p), b = lab(q); return Math.hypot(a.L - b.L, a.a - b.a, a.b - b.b); };
const warm = c => c.C > 4.5 && c.h > 25 && c.h < 100, blue = c => c.C > 4.5 && c.h > 230 && c.h < 310;
const brown = c => warm(c) && c.L < 48, black = c => c.L < 20 && c.C < 5;

function pair(A, B) {
  const a = lab(A.hex), b = lab(B.hex), d = Math.abs(a.L - b.L), e = dE(A.hex, B.hex);
  let s = 0, k = '';
  if (a.L < 30 && b.L < 30) { s = 5; k = 'donker'; }
  else if (a.L > 82 && b.L > 82) { s = 6; k = 'licht'; }
  else if (e < 9) { s = 3; k = 'toon'; }
  else if (d < 14 && e < 20) { s = -7; k = 'netniet'; }
  else if (d > 34) { s = 11; k = 'contrast'; }
  else { s = 5; k = 'zacht'; }
  if ((warm(a) && blue(b)) || (warm(b) && blue(a))) { s += 5; k = 'warmblauw'; }
  if ((brown(a) && black(b)) || (brown(b) && black(a))) { s -= 7; k = 'bruinzwart'; }
  const hd = Math.min(Math.abs(a.h - b.h), 360 - Math.abs(a.h - b.h));
  if (a.C > 18 && b.C > 18 && hd > 35 && hd < 150) { s -= 9; k = 'bots'; }
  return { s, k };
}
export const OCC = { Alles: 2.1, Casual: 1.7, Werk: 2.7, Sport: 1, Feest: 3 };
export const beschikbaar = p => !p.status || p.status === 'ok';
export const seizoenNu = (d = new Date()) => ['Winter', 'Lente', 'Zomer', 'Herfst'][Math.floor((d.getMonth() + 1) % 12 / 3)];
export const pieces = o => [o.laag, o.top, o.broek, o.schoen].filter(Boolean);
export const key = o => [o.top?.id, o.laag?.id || '-', o.broek?.id, o.schoen?.id].join('|');
const agree = o => !(o.laag && o.laag.cat === 'Overshirts' && (!o.broek || o.top.w > 2 || o.top.cat === 'Overhemden'));

export function score(o, ctx = {}) {
  const P = pieces(o), n = [];                        // n: [punten, tekst]
  let s = 58;
  const onder = o.broek || o.top;                     // bij een jurk of thobe is er geen broek
  const tb = o.broek ? pair(o.top, o.broek) : { s: 7, k: 'een' }, bs = pair(onder, o.schoen), ts = pair(o.top, o.schoen);
  s += tb.s * 1.25 + bs.s * .8 + ts.s * .45;
  const T = o.top.color, B = onder.color, S = o.schoen.color, cap = t => t[0].toUpperCase() + t.slice(1);
  const uit = {
    een: `Eén lang stuk is meteen een complete look. Houd de schoenen simpel.`,
    contrast: `${cap(T)} op ${B} geeft een duidelijk contrast. Dat werkt altijd.`,
    warmblauw: `${cap(T)} en ${B}: warm tegen blauw, die twee versterken elkaar.`,
    licht: `Licht op licht oogt rustig en duur. Houd de rest ook simpel.`,
    donker: `Donker van boven tot onder: strak, en het maakt je langer.`,
    toon: `Top en broek zitten in één kleur, dat oogt als een set.`,
    zacht: `${cap(T)} en ${B} liggen dicht bij elkaar, een zachte combinatie.`,
    netniet: `${cap(T)} en ${B} lijken nét niet op elkaar. Kies meer verschil.`,
    bruinzwart: `${cap(T)} en ${B} vechten met elkaar. Kies één van de twee.`,
    bots: `${cap(T)} en ${B} vragen allebei aandacht.`,
  };
  n.push([tb.s, uit[tb.k]]);
  if (bs.k === 'bruinzwart') n.push([-6, `Een ${S}e schoen onder ${B} komt hard over.`]);
  if (o.laag) {
    const lt = pair(o.laag, o.top), lb = pair(o.laag, onder); s += lt.s * .35 + lb.s * .25 - 4;
    n.push([4, o.laag.cat === 'Overshirts' ? `Draag het overshirt open, dan blijft ${T} zichtbaar.` : 'De jas maakt de look af.']);
  }
  const echo = [o.top, o.laag].filter(Boolean).find(p => dE(p.hex, o.schoen.hex) < 15);
  if (echo && dE(echo.hex, onder.hex) > 20) { s += 7; n.push([7, `Je schoenen pakken het ${echo.color} van boven terug. Daardoor klopt het geheel.`]); }
  const fs = P.map(p => p.f), sp = Math.max(...fs) - Math.min(...fs), av = fs.reduce((a, b) => a + b) / fs.length;
  s += [9, 5, -7, -20][sp];
  if (sp >= 2) { const lo = P.find(p => p.f === Math.min(...fs)), hi = P.find(p => p.f === Math.max(...fs)); n.push([-8, `${lo.name} is een stuk sportiever dan ${hi.name.toLowerCase()}.`]); }
  const pr = P.filter(p => p.print).length; if (pr === 1 && sp < 2) { s += 3; n.push([5, 'Eén print is genoeg. De rest blijft effen, precies goed.']); } if (pr > 1) s -= 12;
  if (ctx.occ && ctx.occ !== 'Alles' && OCC[ctx.occ]) { const d = Math.abs(av - OCC[ctx.occ]); s += 6 - d * 13; if (d > .9) n.push([-6, av < OCC[ctx.occ] ? `Aan de sportieve kant voor ${ctx.occ.toLowerCase()}.` : `Vrij netjes voor ${ctx.occ.toLowerCase()}.`]); }
  if (ctx.temp != null) {
    const need = ctx.temp < 4 ? 6 : ctx.temp < 9 ? 5 : ctx.temp < 14 ? 4 : ctx.temp < 18 ? 3 : ctx.temp < 23 ? 2 : 1, have = o.top.w + (o.laag?.w || 0), d = have - need;
    s -= d > 0 ? d * 7 : -d * 4;
    if (d <= -2) n.push([-7, ctx.jas ? `Het is ${Math.round(ctx.temp)}°, trek er een jas overheen.` : `Het is ${Math.round(ctx.temp)}°. Doe er een warme jas bij, die staat nog niet in je kast.`]);
    if (d >= 2) n.push([-6, `Aan de warme kant voor ${Math.round(ctx.temp)}°.`]);
  }
  if (ctx.seizoen) for (const p of P) if (p.season?.length && !p.season.includes(ctx.seizoen)) s -= 9;
  if (ctx.rain >= 50) {
    if (o.schoen.suede) { s -= 13; n.push([-9, 'Kans op regen: laat suède schoenen staan.']); }
    if (o.broek && lab(o.broek.hex).L > 85) { s -= 5; n.push([-5, 'Lichte broek en regen is een risico.']); }
  }
  if (ctx.today) for (const p of [o.top, o.broek].filter(Boolean)) { const nu = ctx.today.getTime(), dd = (p.worn || []).map(l => (nu - new Date(l + 'T12:00')) / 864e5).filter(d => d > .55); if (dd.length && Math.min(...dd) < 3.5) s -= 9; }
  if (o.schoen.cat === 'Schoenen' && !o.schoen.sneaker && o.schoen.f >= 3 && onder.f >= 3) n.push([3, 'Laat je enkel vrij of draag onzichtbare sokken.']);
  if (o.top.id === 'k06' || o.top.id === 'k07') n.push([2, 'Draag het shirt los, de boord hoort op je heup te vallen.']);
  if (s > 70) s = 70 + (s - 70) * .66;
  s = Math.max(20, Math.min(98, Math.round(s)));
  n.sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]));
  return { s, n };
}
export const bySlot = (items, slot) => items.filter(p => SLOT[p.cat] === slot && beschikbaar(p));
/** Alle combinaties, beste eerst. `must` = een stuk dat erin moet zitten. */
export function looks(items, ctx, must) {
  const pak = slot => { const l = bySlot(items, slot); return must && SLOT[must.cat] === slot ? l.filter(p => p.id === must.id) : l; };
  const m = must && SLOT[must.cat], B = pak('broek'), S = pak('schoen'), L = pak('laag');
  let kaal = [];
  if (m !== 'een') for (const top of pak('top')) for (const broek of B) for (const schoen of S) kaal.push({ top, laag: null, broek, schoen });
  if (m !== 'top' && m !== 'broek') for (const top of pak('een')) for (const schoen of S) kaal.push({ top, laag: null, broek: null, schoen });
  for (const o of kaal) o.s = score(o, ctx).s;
  kaal.sort((a, b) => b.s - a.s);
  // Bij een heel grote kast alleen de beste basislooks met een laag uitbreiden, dat houdt het snel.
  const met = []; for (const o of kaal.slice(0, 6000)) for (const laag of L) { const q = { ...o, laag }; if (agree(q)) { q.s = score(q, ctx).s; met.push(q); } }
  return (m === 'laag' ? met : kaal.concat(met)).sort((a, b) => b.s - a.s);
}
/** Zet een stuk in een look en houdt hem compleet (jurk of thobe: geen broek). */
export function plaats(o, slot, p, items, ctx) {
  if (slot === 'top' && p && SLOT[p.cat] === 'een') return { ...o, top: p, broek: null, laag: o.laag?.cat === 'Overshirts' ? null : o.laag };
  const q = { ...o, [slot]: p };
  if (!q.broek) q.broek = SLOT[q.top.cat] === 'een' ? null : bySlot(items, 'broek').map(b => [score({ ...q, broek: b }, ctx).s, b]).sort((a, b) => b[0] - a[0])[0]?.[1] || null;
  return q;
}
export const GOED = 78;
export function beter(o, items, ctx) {
  const now = score(o, ctx).s; let best = null;
  for (const slot of o.broek ? ['schoen', 'broek', 'top', 'laag'] : ['schoen', 'laag']) for (const p of [...bySlot(items, slot), ...(slot === 'laag' && o.laag ? [null] : [])]) {
    if (p?.id === o[slot]?.id) continue; const q = { ...o, [slot]: p }; if (!agree(q)) continue;
    const d = score(q, ctx).s - now; if (d > 3 && (!best || d > best.d)) best = { slot, p, d };
  }
  return best;
}
export function koopwaarde(items, koop) {
  const base = looks(items, {}).filter(o => o.s >= GOED);
  return { base: base.length, list: koop.map(v => {
    if (SLOT[v.cat] === 'laag') return { v, n: base.filter(o => !o.laag && score({ ...o, laag: v }).s >= GOED).length, jas: true };
    return { v, n: looks([...items, v], {}, v).filter(o => o.s >= GOED).length };
  }).sort((a, b) => b.n - a.n) };
}
export function kleurVan(hex) {
  const c = lab(hex);
  if (c.C < 6) return c.L < 18 ? 'zwart' : c.L < 36 ? 'antraciet' : c.L < 72 ? 'grijs' : c.L < 88 ? 'lichtgrijs' : 'wit';
  if (c.h > 50 && c.h < 105 && c.C < 26) return c.L > 88 ? 'crème' : c.L > 70 ? 'beige' : c.L > 45 ? 'taupe' : c.L > 28 ? 'bruin' : 'donkerbruin';
  if (c.h < 20 || c.h > 340) return c.L > 65 ? 'roze' : c.L < 32 ? 'bordeaux' : 'rood';
  if (c.h < 50) return c.L < 45 ? 'bruin' : c.C < 30 ? 'lichtroze' : 'oranje';
  if (c.h < 100) return c.C > 45 && c.h < 75 ? 'oranje' : c.L < 60 ? 'camel' : 'geel';
  if (c.h < 200) return c.C < 25 && c.L < 55 ? 'olijf' : 'groen';
  if (c.h < 300) return c.L < 28 ? 'navy' : c.L > 65 ? 'lichtblauw' : 'blauw';
  return 'paars';
}
