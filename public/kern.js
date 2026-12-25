// Kern: gedeelde staat, datamodel, opslag (IndexedDB) en kleine hulpjes. Zie docs/ARCHITECTUUR.md.
import { CATS, SLOT, STATUS, SOORT, KLEUREN, REDEN } from './data.js';
import { CONFIG } from './config.js';

export const $ = i => document.getElementById(i);
export const E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
export const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const datum = (iso, o) => new Date(iso + 'T12:00').toLocaleDateString('nl-NL', o);
export const eur = (v, o) => v.toLocaleString('nl-NL', { style: 'currency', currency: 'EUR', ...o });
export const uid = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const stil = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const opt = (l, v) => l.map(([k, t]) => `<option value="${E(k)}" ${k == v ? 'selected' : ''}>${E(t)}</option>`).join('');
const IC = { hart: 'M12 20s-7.5-4.600-7.500-10A4.300 4.300 0 0 1 12 7.200 4.300 4.300 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z', deel: 'M12 15V4m0 0L8 8m4-4 4 4M5 12v7h14v-7', plus: 'M12 5v14M5 12h14', weg: 'M6 6l12 12M18 6 6 18', pijl: 'M9 5l7 7-7 7' };
export const ic = n => `<svg class="i" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
let tt; export const toast = t => { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 3200); };

/* ---------- staat ---------- */
/** S = de kast, O = look op het podium, W = weer van vandaag */
export const st = { S: null, O: null, W: null };
export const by = id => st.S.items.find(p => p.id === id);
/** Ook stukken die naar het archief zijn, voor het dagboek. */
export const ooit = id => by(id) || st.S.archief.find(p => p.id === id);
/** Kosten per keer in beeld? */
export const kpk = () => !CONFIG.kostenSchakelaar || st.S.kosten !== false;
const url = {};
export const src = p => p.blob ? url[p.blob] || '' : p.img || '';

/* ---------- datamodel ---------- */
const HEX = /^#[0-9a-f]{6}$/i, lijst = (v, d) => Array.isArray(v) ? v.filter(x => typeof x === 'string') : d;
export function gelegenheidVoor(p) {
  const l = { 1: ['Casual'], 2: ['Casual', 'Werk'], 3: ['Casual', 'Werk', 'Feest'], 4: ['Werk', 'Feest'] }[p.f] || ['Casual'];
  if (p.cat === 'Schoenen' && p.f === 2) return [...l, 'Feest'];
  if (p.sneaker && p.f === 1) return [...l, 'Sport'];
  return SLOT[p.cat] === 'laag' ? ['Casual', 'Werk', 'Feest'] : l;
}
/** Maakt van oude, geïmporteerde of nieuwe gegevens een volledig en veilig item. */
export function normaliseer(p) {
  const cat = CATS.includes(p.cat) ? p.cat : 'Shirts', [, , f, w] = SOORT[cat];
  const q = { ...p, id: String(p.id || uid()), name: String(p.name || 'Kledingstuk'), cat, color: String(p.color || 'onbekend'), hex: HEX.test(p.hex) ? p.hex : '#999999', brand: String(p.brand || ''), material: String(p.material || (p.suede ? 'Suède' : '')), f: +p.f || f, w: +p.w || w, price: p.price == null || p.price === '' || !(+p.price >= 0) ? null : +p.price, fav: !!p.fav,
    status: STATUS[p.status] ? p.status : p.ordered ? 'besteld' : p.wash ? 'was' : 'ok', note: String(p.note || ''), noteDate: String(p.noteDate || ''), season: lijst(p.season, p.summer ? ['Lente', 'Zomer'] : []), worn: [] };
  q.suede = /su[eè]de|nubuck/i.test(q.material); q.occ = lijst(p.occ, gelegenheidVoor(q));
  if (q.img && !/^img\/\w+\.webp$/.test(q.img)) delete q.img;
  if (q.blob && !/^b\w+$/.test(q.blob)) delete q.blob;
  q.verv = p.verv && REDEN[p.verv.reden] ? { reden: p.verv.reden, wens: p.verv.wens === 'zelfde' ? 'zelfde' : 'beter', op: String(p.verv.op || '') } : null;
  for (const k of ['wash', 'ordered', 'summer']) delete q[k];
  return q;
}
const leeg = () => ({ v: 2, items: CONFIG.start, archief: [], kosten: true, outfits: [], wearLogs: [], trips: [], plaats: { n: 'Den Haag', lat: 52.08, lon: 4.31 }, occ: 'Alles', weerHand: null, kleur: 'rustig' });
/** Zet versie 1 (looks, log, trip) om naar versie 2 (outfits, wearLogs, trips). */
export function migreer(o) {
  const n = { ...leeg(), ...(o || {}) };
  if (o && o.v !== 2) {
    n.outfits = (o.looks || []).map(l => ({ id: uid(), k: l.k, ids: l.ids, name: '', at: l.at }));
    n.wearLogs = Object.entries(o.log || {}).map(([date, l]) => ({ id: uid(), date, items: l.ids, outfit: l.k }));
    n.trips = o.trip ? [{ id: uid(), ...o.trip }] : []; n.occ = 'Alles';
  }
  for (const k of ['looks', 'log', 'trip']) delete n[k];
  n.v = 2; n.items = structuredClone(n.items).map(normaliseer); n.archief = structuredClone(Array.isArray(n.archief) ? n.archief : []).map(normaliseer);
  for (const k of ['outfits', 'wearLogs', 'trips']) if (!Array.isArray(n[k])) n[k] = [];
  return n;
}
/** worn staat niet in de opslag: het wordt altijd uit wearLogs berekend. */
export function telDragen() {
  const m = new Map([...st.S.archief, ...st.S.items].map(p => [p.id, (p.worn = [])]));
  for (const l of [...st.S.wearLogs].sort((a, b) => a.date < b.date ? -1 : 1)) for (const id of new Set(l.items)) { const a = m.get(id); if (a && a.at(-1) !== l.date) a.push(l.date); }
}
export const cpw = p => p.price == null ? null : p.price / Math.max(1, p.worn.length);
export const laatst = p => p.worn.at(-1) || '';
export const dagenGeleden = p => laatst(p) ? Math.round((new Date(day() + 'T12:00') - new Date(laatst(p) + 'T12:00')) / 864e5) : Infinity;
export const kleurgroep = c => (KLEUREN.find(([, r]) => r.test(String(c).toLowerCase().replace(/gebroken wit/, 'wit'))) || ['Overig'])[0];
export const kleurgroepen = c => { const l = KLEUREN.filter(([, r]) => r.test(String(c).toLowerCase())).map(x => x[0]); return l.length ? l : ['Overig']; };

/* ---------- opslag ---------- */
const idb = new Promise((r, j) => { const q = indexedDB.open('paskamer', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); });
const tx = async (m, f) => { const d = await idb; return new Promise((r, j) => { const t = d.transaction('kv', m), q = f(t.objectStore('kv')); t.oncomplete = () => r(q?.result); t.onerror = t.onabort = () => j(t.error); }); };
export const get = k => tx('readonly', s => s.get(k)), put = (k, v) => tx('readwrite', s => s.put(v, k)), del = k => tx('readwrite', s => s.delete(k));
/** De kast zoals hij bewaard en geëxporteerd wordt. */
export const kaal = () => { const z = l => l.map(({ worn, ...p }) => p); return { ...st.S, items: z(st.S.items), archief: z(st.S.archief) }; };
/** Direct in beeld, op de achtergrond bewaard. */
export const save = () => put(CONFIG.opslag, kaal()).catch(() => toast('Opslaan lukt niet. Is er nog ruimte op je telefoon?'));
let teller = 0; export const versie = () => teller; export const gewijzigd = () => { teller++; return save(); };
export async function laadFoto(p) { if (p.blob && !url[p.blob]) { const b = await get(p.blob); if (b) url[p.blob] = URL.createObjectURL(b); } }
export async function bewaarFoto(p, r) { const k = 'b' + uid(), oud = p.blob; await put(k, r.blob); url[k] = URL.createObjectURL(r.blob); p.blob = k; p.hex = r.hex; if (oud) wisFoto(oud); }
export async function zetFoto(k, b) { await put(k, b); if (url[k]) URL.revokeObjectURL(url[k]); url[k] = URL.createObjectURL(b); }
export function wisFoto(k) { del(k).catch(() => {}); if (url[k]) { URL.revokeObjectURL(url[k]); delete url[k]; } }
/** Leest een kast; bij de eerste keer versie 2 blijft de oude versie als reserve staan. */
export async function lees() {
  const o = await get(CONFIG.opslag); if (o && o.v !== 2) await put('reserve-v1:' + CONFIG.id, o);
  return migreer(o);
}

/* ---------- dragen ---------- */
export function draagLook(k, ids, vervang) {
  const d = day(), S = st.S, i = S.wearLogs.findIndex(l => l.date === d && l.outfit === k);
  if (i >= 0) S.wearLogs.splice(i, 1);
  else { if (vervang) S.wearLogs = S.wearLogs.filter(l => !(l.date === d && l.podium)); S.wearLogs.push({ id: uid(), date: d, items: ids, outfit: k, podium: !!vervang }); }
  telDragen(); gewijzigd(); return i < 0;
}
export function draagStuk(id) {
  const d = day(), S = st.S, i = S.wearLogs.findIndex(l => l.date === d && !l.outfit && l.items[0] === id);
  if (i >= 0) S.wearLogs.splice(i, 1); else S.wearLogs.push({ id: uid(), date: d, items: [id], outfit: null });
  telDragen(); gewijzigd(); return i < 0;
}

/* ---------- vervangen ---------- */
/** Haalt een stuk uit de kast en bewaart het in het archief. Met `nieuw` neemt dat stuk de plek over in outfits en reizen. */
export function archiveer(oud, nieuw) {
  const S = st.S; S.items = S.items.filter(p => p !== oud); oud.gearchiveerd = day(); oud.verv = null; S.archief.unshift(oud);
  if (nieuw) {
    const wissel = ids => { for (const s in ids) if (ids[s] === oud.id) ids[s] = nieuw.id; }, sleutel = i => [i.top, i.laag || '-', i.broek, i.schoen].join('|');
    for (const o of S.outfits) { wissel(o.ids); o.k = sleutel(o.ids); } S.outfits = S.outfits.filter((o, i, a) => a.findIndex(x => x.k === o.k) === i);
    for (const t of S.trips) { for (const d of t.dagen) { wissel(d.ids); d.k = sleutel(d.ids); } for (const x of t.lijst) if (x.id === oud.id) { x.id = nieuw.id; x.ok = false; } t.lijst = t.lijst.filter((x, i, a) => a.findIndex(y => y.id === x.id) === i); }
  }
  gewijzigd();
}

/* ---------- schermen ---------- */
export const scherm = {};                              // tabnaam -> tekenfunctie
export const nu = () => document.body.dataset.tab;
export function ga(t) {
  document.body.dataset.tab = t;
  for (const s of ['passen', 'kast', 'inzicht', 'koffer']) $(s).hidden = s !== t;
  document.querySelectorAll('nav button').forEach(b => b.dataset.t === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  scherm[t](true); scrollTo(0, 0);
}
export const ververs = () => scherm[nu()]();
/** Paneel van onderen; geeft het inhoudselement terug. */
export function sheet(h) { const b = $('db'); b.innerHTML = h; b.onclick = b.onsubmit = b.onchange = b.oninput = null; if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; return b; }
export const sluit = () => $('dlg').close();
