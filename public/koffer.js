// Koffer: reizen met looks per dag en een afvinklijst (capsule wardrobe).
import { SLOT } from './data.js';
import { looks, pieces, key, GOED } from './stijl.js';
import { $, E, day, datum, st, by, src, ic, uid, opt, toast, sheet, sluit, scherm, gewijzigd, save } from './kern.js';
import { kaart, openLook, ids, uitIds } from './passen.js';
import { om, haal, met, natheid, zoekPlaats, HAND } from './weer.js';

let open = null; export const herstelKoffer = () => { open = null; };
const klaar = t => { const l = [...t.lijst.filter(x => by(x.id)), ...t.extra]; return [l.filter(x => x.ok).length, l.length]; };
const wanneer = t => `${t.van ? `${datum(t.van, { day: 'numeric', month: 'long' })}, ` : ''}${t.dagen.length} ${t.dagen.length === 1 ? 'dag' : 'dagen'}`;
function teken() { const t = st.S.trips.find(x => x.id === open); t ? tekenReis(t) : tekenLijst(); }
function tekenLijst() {
  const l = st.S.trips;
  $('koffer').innerHTML = `<div class="pg"><div class="hd"><h2>Koffer</h2>${l.length ? '<button class="ink" data-nieuw>Nieuwe reis</button>' : ''}</div>${l.length ? `<div class="rz">${l.map(t => { const [a, b] = klaar(t); return `<button data-open="${E(t.id)}"><span class="rzi">${t.lijst.slice(0, 5).map(x => by(x.id)).filter(Boolean).map(p => `<img src="${E(src(p))}" alt="">`).join('')}</span><b>${E(t.n)}</b><span class="soft">${wanneer(t)}</span><span class="bar"><i style="width:${b ? a / b * 100 : 0}%"></i></span><span class="soft">${a} van ${b} ingepakt</span></button>`; }).join('')}</div>` : `<p class="niks">Vertel waar je heen gaat. De app kiest zo min mogelijk stukken die allemaal met elkaar combineren.</p>${form()}`}</div>`;
  if (!l.length) bind();
}
const form = () => { const m = new Date(); m.setDate(m.getDate() + 7); return `<form id="kf" style="max-width:560px"><label>Naam van je reis<input id="k_n" maxlength="40" placeholder="Bijv. Weekend weg"></label><label>Weer<select id="k_w">${opt([['stad', 'Zoek het op voor mijn bestemming'], ...HAND.map(h => [h[0], h[1]])], 'stad')}</select></label><label id="k_sl">Stad<input id="k_s" placeholder="Bijv. Marrakech" autocomplete="off"></label><div class="two"><label>Vertrek<input id="k_v" type="date" required value="${day(m)}"></label><label>Aantal dagen<input id="k_d" type="number" inputmode="numeric" min="1" max="21" required value="4"></label></div><label>Gelegenheid<select id="k_o">${opt([['Alles', 'Van alles wat'], ['Casual', 'Casual'], ['Werk', 'Werk'], ['Feest', 'Feest']], 'Alles')}</select></label><button class="ink" id="k_b">Pak mijn koffer</button></form>`; };
function bind() {
  $('k_w').onchange = () => { $('k_sl').hidden = $('k_w').value !== 'stad'; };
  $('kf').onsubmit = async e => { e.preventDefault(); const b = $('k_b'), w = $('k_w').value; if (w === 'stad' && !$('k_s').value.trim()) return toast('Vul een stad in, of kies zelf het weer.');
    b.disabled = true; b.textContent = 'Koffer pakken…';
    try { await pak({ naam: $('k_n').value.trim(), stad: w === 'stad' ? $('k_s').value.trim() : '', hand: HAND.find(h => h[0] === w), van: $('k_v').value, n: Math.min(21, Math.max(1, +$('k_d').value || 1)), occ: $('k_o').value }); } catch { toast('Het weer opzoeken lukt niet. Probeer het opnieuw of kies zelf het weer.'); }
    if (b.isConnected) { b.disabled = false; b.textContent = 'Pak mijn koffer'; } };
}
/** Weer per dag: verwachting, of bij een reis ver vooruit dezelfde dagen een jaar eerder. */
async function reisweer({ stad, hand, van, n }) {
  if (hand) return { T: Array(n).fill(hand[2]), R: Array(n).fill(0), tekst: `Zelf gekozen: ${hand[1].toLowerCase()}.`, plek: '' };
  const p = await zoekPlaats(stad); if (!p) return null;
  const a = new Date(van + 'T12:00'), z = new Date(a); z.setDate(z.getDate() + n - 1); let T = [], R = [], tekst;
  const vraag = async (u, x, y) => (await haal(`${u}latitude=${p.lat}&longitude=${p.lon}&daily=apparent_temperature_max,${u === om ? 'precipitation_probability_max' : 'precipitation_sum'}&timezone=auto&start_date=${day(x)}&end_date=${day(y)}`, 9000)).daily;
  if (Math.round((z - new Date()) / 864e5) <= 14 && van >= day()) {
    try { const d = await vraag(om, a, z); T = d.apparent_temperature_max; R = d.precipitation_probability_max; }
    catch (e) { const m = await met(p.lat, p.lon); for (let i = 0; i < n; i++) { const q = new Date(a); q.setDate(q.getDate() + i); const g = m.dagen[day(q)]; if (!g) { if (!i) throw e; break; } T.push(g.t); R.push(natheid(g.mm)); } }
    tekst = `Verwacht: ${Math.round(Math.min(...T))} tot ${Math.round(Math.max(...T))}°${R.some(x => x >= 50) ? ', met kans op regen' : ', vooral droog'}.`;
  } else {
    const x = new Date(a), y = new Date(z); do { x.setFullYear(x.getFullYear() - 1); y.setFullYear(y.getFullYear() - 1); } while (y > new Date(Date.now() - 7 * 864e5));
    const d = await vraag('https://archive-api.open-meteo.com/v1/archive?', x, y); T = d.apparent_temperature_max; R = d.precipitation_sum.map(v => v > 2 ? 60 : 10);
    tekst = `Voor een verwachting is het te vroeg. Een jaar eerder was het ${Math.round(Math.min(...T))} tot ${Math.round(Math.max(...T))}°.`;
  }
  return { T, R, tekst, plek: p.n };
}
async function pak(v) {
  const wie = st.ik, w = await reisweer(v); if (st.ik !== wie) return; if (!w) return toast('Deze stad vind ik niet. Probeer een andere spelling.');
  const { T, R } = w, { n, occ } = v, S = st.S, passend = S.items.filter(x => !['besteld', 'uitgeleend'].includes(x.status) && (occ === 'Alles' || x.occ.includes(occ))).map(x => ({ ...x, status: 'ok' }));
  // greedy: elke dag de beste look, met voorkeur voor wat al in de koffer zit
  const in_ = new Set(), tel = {}, dagen = [], maxB = Math.ceil(n / 3) + 1, soort = id => SLOT[by(id).cat];
  for (let i = 0; i < n; i++) { let best, bs = -1e9; const nb = [...in_].filter(id => soort(id) === 'broek').length, ns = [...in_].filter(id => soort(id) === 'schoen').length;
    for (const o of looks(passend, { occ, temp: T[i] ?? T.at(-1), rain: R[i] ?? 0 }).slice(0, 3000)) { let s = o.s;
      if (o.broek && !in_.has(o.broek.id)) s -= nb >= maxB ? 60 : i ? 9 : 0; if (!in_.has(o.schoen.id)) s -= ns >= 2 ? 80 : i ? 14 : 0; if (o.laag && !in_.has(o.laag.id)) s -= 5;
      s -= (tel[o.top.id] || 0) * 22 + (o.broek && dagen.at(-1)?.ids.broek === o.broek.id ? 7 : 0) + (tel[key(o)] || 0) * 40; if (s > bs) { bs = s; best = o; } }
    if (!best) return toast('Er zijn te weinig passende stukken in je kast.');
    for (const q of pieces(best)) in_.add(q.id); tel[best.top.id] = (tel[best.top.id] || 0) + 1; tel[key(best)] = 1; dagen.push({ k: key(best), t: T[i] != null ? Math.round(T[i]) : null, ids: ids(best) }); }
  const orde = ['laag', 'top', 'een', 'broek', 'schoen'], t = { id: uid(), n: v.naam || w.plek || 'Reis', van: v.van, weer: w.tekst, dagen, lijst: [...in_].sort((x, y) => orde.indexOf(soort(x)) - orde.indexOf(soort(y))).map(id => ({ id, ok: false })),
    extra: [`${n + 1}x ondergoed`, `${n + 1}x sokken`, 'Slaapkleding', Math.min(...T) < 12 && ![...in_].some(id => by(id).cat === 'Jassen') && 'Warme jas', R.some(x => x >= 50) && 'Paraplu', Math.max(...T) > 21 && 'Zonnebril', 'Oplader', 'Toilettas', 'Paspoort of ID'].filter(Boolean).map(x => ({ t: x, ok: false })) };
  S.trips.unshift(t); open = t.id; gewijzigd(); if ($('dlg').open) sluit(); teken(); scrollTo(0, 0);
}
function tekenReis(t) {
  const [a, b] = klaar(t), mee = t.lijst.map(x => by(x.id)).filter(Boolean), in_ = new Set(mee.map(p => p.id)), combi = looks(mee.map(p => ({ ...p, status: 'ok' })), {}).filter(o => o.s >= GOED).length;
  $('koffer').innerHTML = `<div class="pg"><button class="tekst" data-terug>Alle reizen</button><h2>${E(t.n)}</h2><p style="margin:10px 0 16px;max-width:58ch">${wanneer(t)}. ${E(t.weer)}</p>
  <div class="rowx">${t.dagen.map((d, i) => { const o = uitIds(d.ids); return `<div>${kaart(d.ids) || '<p>Een stuk van deze look is weg.</p>'}<p class="dg">Dag ${i + 1}${d.t != null ? `, ${d.t}°` : ''}${o && pieces(o).some(p => !in_.has(p.id)) ? '<br>Ligt niet helemaal in je koffer' : ''}</p></div>`; }).join('')}</div>
  <div class="blk"><div class="hd" style="margin:0"><h3>In je koffer</h3><button class="line" data-kies>Stukken kiezen</button></div><p id="kv">${a} van ${b} ingepakt. ${mee.length} stukken, goed voor ${combi} combinaties.</p><span class="bar"><i id="kb" style="width:${b ? a / b * 100 : 0}%"></i></span>
  <div>${t.lijst.map((x, i) => { const p = by(x.id); return p ? `<label class="ck"><input type="checkbox" id="c${i}" data-c="${i}" ${x.ok ? 'checked' : ''}><img src="${E(src(p))}" alt=""><span>${E(p.name)}${p.status !== 'ok' ? ` <em>(nu niet beschikbaar)</em>` : ''}</span></label>` : ''; }).join('')}${t.extra.map((x, i) => `<div class="ckr"><label class="ck x"><input type="checkbox" id="e${i}" data-e="${i}" ${x.ok ? 'checked' : ''}><span>${E(x.t)}</span></label><button class="wg" data-xe="${i}" aria-label="${E(x.t)} weghalen">${ic('weg')}</button></div>`).join('')}</div>
  <form id="xf" class="xf"><input id="x_t" maxlength="40" placeholder="Zelf iets toevoegen" aria-label="Zelf iets toevoegen"><button class="line">Zet erbij</button></form></div>
  <div class="btns" style="margin-top:36px"><button class="line" data-wegr>Reis verwijderen</button></div></div>`;
  $('xf').onsubmit = e => { e.preventDefault(); const v = $('x_t').value.trim(); if (!v) return; t.extra.push({ t: v, ok: false }); save(); teken(); $('x_t').focus(); };
}
function kiesStukken(t) {
  const s = sheet(`<h2>Wat gaat er mee?</h2><div class="pick">${st.S.items.filter(p => p.status !== 'besteld').map(p => `<button class="it" data-k="${E(p.id)}" aria-pressed="${t.lijst.some(x => x.id === p.id)}"><span class="bx"><img loading="lazy" src="${E(src(p))}" alt=""></span>${E(p.name)}</button>`).join('')}</div><button class="ink plak" data-ok>Klaar</button>`);
  s.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('ok' in b.dataset) return sluit(); const id = b.dataset.k, i = t.lijst.findIndex(x => x.id === id); if (i >= 0) t.lijst.splice(i, 1); else t.lijst.push({ id, ok: false }); b.setAttribute('aria-pressed', i < 0); gewijzigd(); };
  $('dlg').addEventListener('close', () => { if (open === t.id) teken(); }, { once: true });
}
$('koffer').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset, t = st.S.trips.find(x => x.id === open);
  if (d.lk) return openLook(d.lk); if (d.open) { open = d.open; teken(); scrollTo(0, 0); }
  if ('terug' in d) { open = null; teken(); } if ('nieuw' in d) { sheet(`<h2>Nieuwe reis</h2>${form()}`); bind(); } if ('kies' in d) kiesStukken(t);
  if ('xe' in d) { t.extra.splice(d.xe, 1); save(); teken(); }
  if ('wegr' in d) { if (b.textContent === 'Reis verwijderen') { b.textContent = 'Zeker weten? Tik nog eens'; return; } st.S.trips = st.S.trips.filter(x => x !== t); open = null; gewijzigd(); teken(); toast('Reis verwijderd'); } });
$('koffer').addEventListener('change', e => { const d = e.target.dataset, t = st.S.trips.find(x => x.id === open); if (!t) return; if ('c' in d) t.lijst[d.c].ok = e.target.checked; else if ('e' in d) t.extra[d.e].ok = e.target.checked; else return;
  const [a, b] = klaar(t); $('kb').style.width = `${a / b * 100}%`; $('kv').textContent = $('kv').textContent.replace(/^\d+ van \d+/, `${a} van ${b}`); save(); if (a === b) toast('Alles zit erin. Goede reis!'); });
scherm.koffer = teken;
