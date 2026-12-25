// Vervangen: aangeven dat een stuk op is, suggesties uitrekenen en het nieuwe stuk de plek laten overnemen.
import { SLOT, SOORT, REDEN, VARIANT, VORM, SHOPS, KLEUREN, stockx } from './data.js';
import { looks, GOED } from './stijl.js';
import { $, E, cap, day, eur, st, src, ic, toast, sheet, sluit, ververs, gewijzigd, cpw, kpk, archiveer } from './kern.js';
import { detail, voegToe } from './kast.js';
import { kies } from './passen.js';

/** Vaak gedragen en nog niet bevestigd dat het goed is? Dan vraagt Inzicht ernaar. */
export const nogGoed = p => { const vanaf = SLOT[p.cat] === 'top' ? 50 : 100; return !p.verv && p.worn.length >= vanaf && p.worn.length >= (p.goedBij || 0) + 25; };
const KLEURWOORD = /\b(gebroken|licht|donker)?\s*-?(wit|witte|zwart|zwarte|antraciet|grijs|grijze|cr[eè]me|beige|camel|taupe|bruin|bruine|olijf|olijfgroene?|groene?|blauwe?|navy|rood|rode|bordeaux|roze|geel|gele|oranje|paarse?)\b/gi;
const TYPE = /shirt|trui|sweater|vest|polo|henley|overhemd|jas|jack|puffer|broek|chino|jeans|pantalon|short|rok|jurk|thobe|djellaba|sneaker|loafer|boot|schoen/i;
/** "Navy fijngebreid shirt" wordt "fijngebreid shirt". Zonder herkenbare soort valt hij terug op de algemene naam. */
export function basis(p) {
  const n = (' ' + p.name + ' ').replace(/(lichtblauwe?|lichtgrijze?|lichtgrijs|lichtroze|donkerbruine?|donkerblauwe?|donkergrijs)/gi, ' ').replace(KLEURWOORD, ' ').replace(/ (wit|cr[eè]me|zwarte?) /gi, ' ').replace(/\s+/g, ' ').trim();
  return !p.print && TYPE.test(n) ? n : p.cat === 'Schoenen' ? p.sneaker ? 'sneakers' : 'schoenen' : SOORT[p.cat][0];
}
const titel = (b, [k, v]) => cap(`${/(shirt|overhemd|vest|jack)$/i.test(b) || (/shirt|overhemd/i.test(b) && !/s$/.test(b)) ? k : v} ${b}`);
const goed = (items, p) => { let n = 0; for (const o of looks(items, {}, p)) { if (o.s < GOED) break; n++; } return n; };
/** Zelfde soort in andere kleuren, gerangschikt op het aantal goede looks met de rest van je kast. */
export function beters(p) {
  const rest = st.S.items.filter(x => x !== p && !x.verv).map(x => ({ ...x, status: 'ok' })), b = basis(p), jeans = /jeans/i.test(b), zelfde = rest.filter(x => x.cat === p.cat).map(x => x.color);
  const nu = goed([...rest, { ...p, status: 'ok' }], p), groep = k => KLEUREN.findIndex(([, r]) => r.test(k)), eigen = groep(p.color);
  const l = VARIANT.filter(v => (!jeans || v[3]) && v[0] !== p.color && !zelfde.includes(v[0]) && !(p.verv?.reden === 'kleur' && groep(v[0]) === eigen))
    .map(v => { const x = { ...p, id: 'v:' + v[0], color: v[0], hex: v[2], print: false, status: 'ok', season: [], worn: [] }; return { v, n: goed([...rest, x], x) }; }).sort((a, b) => b.n - a.n);
  return { nu, b, l: l.filter(x => x.n).slice(0, 3) };
}
const link = (t, u) => `<a target="_blank" rel="noopener" href="${E(u)}">${E(t)}</a>`;
const winkels = (q, p) => `<div class="shops">${p.sneaker ? link('StockX', stockx(q)) : ''}${SHOPS.map(([t, f]) => link(t, f(q))).join('')}</div>`;
function suggesties(p) {
  if (p.verv.wens === 'zelfde') {
    const b = basis(p), q = `${b} ${p.color}`, precies = [p.brand && !p.name.toLowerCase().includes(p.brand.toLowerCase()) ? p.brand : '', p.name].filter(Boolean).join(' ');
    return `<div class="sg"><div><h4>Precies hetzelfde stuk</h4><p>Nieuw, als het nog verkocht wordt${p.verv.reden === 'maat' ? '. Let op je nieuwe maat' : ''}.</p></div><span></span><div class="shops">${p.sneaker ? link('StockX', stockx(precies)) : ''}${link('Zoek op Google', `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(precies)}`)}</div></div>
    <div class="sg"><div><h4>Hetzelfde stuk, tweedehands</h4><p>Vaak goedkoper, en ook als het uit de winkel is.</p></div><span></span><div class="shops">${link('Vinted', `https://www.vinted.nl/catalog?search_text=${encodeURIComponent(precies)}`)}</div></div>
    <div class="sg"><div><h4>${E(cap(q))}</h4><p>Zelfde soort en kleur, van een ander merk.</p></div><span></span>${winkels(q, p)}</div>`;
  }
  const { nu, b, l } = beters(p);
  return l.length ? `<p style="margin-bottom:14px">Met ${E(p.name)} maak je nu ${nu} goede looks. ${l[0].n > nu ? 'Deze kleuren passen het best bij de rest van je kast.' : 'Die kleur is al sterk. Wil je toch wisselen, dan komen deze het dichtst in de buurt.'}</p>` + l.map(({ v, n }) => `<div class="sg"><svg class="v" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="6" fill="#f1f0ee"/><g transform="translate(14 14) scale(.72)"><path d="${VORM[SLOT[p.cat]]}" fill="${v[2]}" stroke="#00000030" stroke-width="1.5" stroke-linejoin="round"/></g></svg><div><h4>${E(titel(b, v))}</h4><p>${n > nu ? `${n - nu} looks meer dan nu` : n === nu ? 'Evenveel looks als nu' : `${nu - n} looks minder dan nu, maar wel een nieuwe kleur`}</p></div><div class="n">${n}<small>looks</small></div>${winkels(`${b} ${v[0]}`, p)}</div>`).join('') : '<p>Je kast is nog te klein om dit uit te rekenen. Kies "Zelfde stuk" om te zoeken.</p>';
}
const kostenVak = p => !kpk() ? '' : p.price != null && p.worn.length ? `<div class="kpr"><p>Je oude stuk kwam uit op ${eur(cpw(p))} per keer.</p><label>Wat kost het nieuwe?<input id="k_np" type="number" inputmode="decimal" min="0" step="0.01" value="${p.price}"></label><p id="k_uit"></p></div>` : '';
function reken(p) { const v = +$('k_np')?.value; if (!$('k_uit')) return; const n = v > 0 && cpw(p) > 0 ? Math.ceil(v / cpw(p) - 1e-9) : 0; $('k_uit').textContent = n ? `Draag het ${n} keer, dan is het per keer even duur als je oude.` : ''; }

export function vervang(p, scroll = 0) {
  if (!p.verv) { p.verv = { reden: 'versleten', wens: SLOT[p.cat] ? 'beter' : 'zelfde', op: day() }; gewijzigd(); ververs(); }
  const v = p.verv, s = sheet(`<div class="vkop"><img src="${E(src(p))}" alt=""><h2>${E(p.name)} vervangen</h2></div>
  <h3>Waarom?</h3><div class="btns chips_" role="group" aria-label="Reden">${Object.entries(REDEN).map(([k, t]) => `<button class="line klein" data-r="${k}" aria-pressed="${v.reden === k}">${t}</button>`).join('')}</div>
  ${SLOT[p.cat] ? `<h3>Wat zoek je?</h3><div class="btns" role="group" aria-label="Wat zoek je">${[['beter', 'Iets beters'], ['zelfde', 'Zelfde stuk']].map(([k, t]) => `<button class="line klein" data-w="${k}" aria-pressed="${v.wens === k}">${t}</button>`).join('')}</div>` : ''}
  <div><h3 style="margin-bottom:12px">Suggesties</h3>${suggesties(p)}</div>${kostenVak(p)}
  <button class="ink" data-a="klaar">Ik heb iets nieuws</button><div class="btns"><button class="line" data-a="terug">Toch nog goed</button><button class="line" data-a="weg">Weg zonder vervanging</button></div>`);
  $('dlg').scrollTop = scroll; reken(p); s.oninput = () => reken(p);
  s.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.r || d.w) { if (d.r) { v.reden = d.r; if (d.r === 'kleur' && SLOT[p.cat]) v.wens = 'beter'; } if (d.w) v.wens = d.w; gewijzigd(); return vervang(p, $('dlg').scrollTop); }
    if (d.a === 'terug') { p.verv = null; p.goedBij = p.worn.length; gewijzigd(); ververs(); detail(p.id); toast('Label weggehaald'); }
    if (d.a === 'weg') { if (b.textContent !== 'Zeker weten? Tik nog eens') { b.textContent = 'Zeker weten? Tik nog eens'; return; } klaar(p); }
    if (d.a === 'klaar') opvolger(p); };
}
function klaar(p, nieuw) { archiveer(p, nieuw); if (st.O && Object.values(st.O).includes(p)) { st.O = null; kies(true); } sluit(); ververs(); toast(nieuw ? `${p.name} is vervangen` : 'Naar je archief verplaatst'); }
function opvolger(p) {
  const l = st.S.items.filter(x => x !== p && !x.verv && SLOT[x.cat] === SLOT[p.cat]);
  const s = sheet(`<h2>Wat komt ervoor in de plaats?</h2><p>Het nieuwe stuk neemt de plek over in je bewaarde outfits en reizen. ${E(p.name)} gaat naar je archief.</p><label class="ink file">Foto van nieuw stuk<input type="file" accept="image/*" id="n_f"></label>${l.length ? `<h3>Of het ligt al in je kast</h3><div class="pick">${l.map(x => `<button class="it" data-n="${E(x.id)}"><span class="bx"><img loading="lazy" src="${E(src(x))}" alt=""></span>${E(x.name)}</button>`).join('')}</div>` : ''}`);
  s.onchange = e => { if (e.target.id === 'n_f' && e.target.files[0]) voegToe([e.target.files[0]], p); };
  s.onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; const n = st.S.items.find(x => x.id === b.dataset.n); if (n.status === 'besteld') n.status = 'ok'; klaar(p, n); };
}
