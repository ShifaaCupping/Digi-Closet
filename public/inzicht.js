// Inzicht: waarde, draagbeurten, kosten per keer, kleuren, stofvangers en (op verzoek) koopadvies.
import { SLOT, KLEUREN, KOOP, SHOPS, REDEN, VORM, stockx } from './data.js';
import { looks, koopwaarde, bySlot, GOED } from './stijl.js';
import { $, E, eur, st, by, src, toast, sheet, sluit, ga, scherm, ververs, gewijzigd, cpw, kleurgroep, dagenGeleden, kpk, datum, telDragen } from './kern.js';
import { detail, tegel, reken } from './kast.js';
import { style } from './passen.js';
import { vervang, nogGoed } from './vervang.js';

let koopOpen = false;
function teken() {
  const I = st.S.items, kop = '<h2>Inzicht</h2>';
  if (!I.length) { $('inzicht').innerHTML = `<div class="pg">${kop}<p class="niks">Zodra er kleding in je kast ligt, zie je hier wat je draagt en wat het je per keer kost.</p><button class="ink" id="izk">Naar mijn kast</button></div>`; $('izk').onclick = () => ga('kast'); return; }
  const pr = I.filter(p => p.price != null), waarde = pr.reduce((a, p) => a + p.price, 0), beurten = [...I, ...st.S.archief].reduce((a, p) => a + p.worn.length, 0);
  const veel = I.filter(p => p.worn.length).sort((a, b) => b.worn.length - a.worn.length).slice(0, 5), mx = veel[0]?.worn.length || 1;
  const kosten = pr.filter(p => p.worn.length).sort((a, b) => cpw(a) - cpw(b));
  const g = {}; for (const p of I) (g[kleurgroep(p.color)] ||= []).push(p); const kl = Object.entries(g).sort((a, b) => b[1].length - a[1].length), km = kl[0][1].length, staal = k => (KLEUREN.find(x => x[0] === k) || [0, 0, '#bbb'])[2];
  const n = reken(), stof = I.filter(p => SLOT[p.cat] && p.status !== 'besteld' && (p.worn.length === 0 || (p.worn.length <= 2 && dagenGeleden(p) > 60))).sort((a, b) => a.worn.length - b.worn.length || (b.price || 0) - (a.price || 0));
  $('inzicht').innerHTML = `<div class="pg">${kop}
  <div class="kpi"><div><b>${I.length}</b>stukken</div><div><b>${pr.length ? eur(waarde, { maximumFractionDigits: 0 }) : '–'}</b>${pr.length === I.length ? 'aankoopwaarde' : `waarde van ${pr.length} ${pr.length === 1 ? 'stuk' : 'stukken'}`}</div><div><b>${beurten}</b>draagbeurten</div></div>
  ${pr.length < I.length ? `<button class="line" id="prz">Prijzen invullen (${I.length - pr.length} open)</button>` : ''}
  ${tekenVervangen(I)}
  <div class="tweek"><div class="blk"><h3>Meest gedragen</h3>${veel.length ? veel.map(p => `<button class="rb" data-it="${E(p.id)}"><img src="${E(src(p))}" alt=""><span><b>${E(p.name)}</b><span class="bar"><i style="width:${p.worn.length / mx * 100}%"></i></span></span><strong>${p.worn.length}x</strong></button>`).join('') : '<p class="soft">Tik op "Vandaag gedragen" bij een outfit. Na een paar dagen zie je hier je favorieten.</p>'}</div>
  ${kpk() ? `<div class="blk"><h3>Kosten per keer dragen</h3>${kosten.length ? [...new Set([...kosten.slice(0, 3), ...kosten.slice(-2)])].map(p => `<button class="rb" data-it="${E(p.id)}"><img src="${E(src(p))}" alt=""><span><b>${E(p.name)}</b><span class="soft">${eur(p.price)}, ${p.worn.length}x gedragen</span></span><strong>${eur(cpw(p))}</strong></button>`).join('') : '<p class="soft">Vul prijzen in en noteer wat je draagt. Hoe vaker je iets draagt, hoe goedkoper het per keer wordt.</p>'}</div>` : ''}</div>
  <div class="blk"><h3>Kleuren in je kast</h3><div class="kls">${kl.map(([k, l]) => `<div class="kl"><span>${k}</span><span class="kb" style="width:${l.length / km * 100}%;background:${staal(k)}"></span><b>${l.length}</b></div>`).join('')}</div></div>
  <div class="blk"><h3>Stofvangers</h3>${stof.length ? `<p class="soft">${stof.length} stukken heb je nooit of zelden genoteerd. Draag ze deze maand een keer, of geef ze door.</p><div class="rowx">${stof.slice(0, 14).map(p => `<div>${tegel(p, `<span class="soft">${p.worn.length ? `${p.worn.length}x gedragen` : 'Nog nooit'}, past in ${n[p.id] || 0} looks</span>`)}<button class="line klein" data-style="${E(p.id)}">Style dit item</button></div>`).join('')}</div>` : '<p class="soft">Geen. Je draagt alles wat je hebt.</p>'}</div>
  ${['top', 'broek', 'schoen'].every(s => bySlot(I, s).length) ? `<details class="blk" id="koop" ${koopOpen ? 'open' : ''}><summary>Wat zou mijn kast completer maken?</summary><div id="kpl"></div></details>` : ''}
  ${st.S.archief.length ? `<details class="blk" id="arch"><summary>Archief (${st.S.archief.length})</summary>${st.S.archief.map(p => `<div class="rb"><img src="${E(src(p))}" alt=""><span><b>${E(p.name)}</b><span class="soft">${p.worn.length}x gedragen${p.gearchiveerd ? `, weg sinds ${datum(p.gearchiveerd, { day: 'numeric', month: 'long' })}` : ''}</span></span><button class="klein tekst" data-terug="${E(p.id)}">Zet terug</button></div>`).join('')}</details>` : ''}</div>`;
  if ($('prz')) $('prz').onclick = prijzen;
  if ($('koop')) { $('koop').ontoggle = () => { koopOpen = $('koop').open; if (koopOpen && !$('kpl').innerHTML) tekenKoop(); }; if (koopOpen) tekenKoop(); }
}
function tekenVervangen(I) {
  const v = I.filter(p => p.verv), g = I.filter(nogGoed).slice(0, 3);
  return v.length || g.length ? `<div class="blk"><h3>Vervangen</h3>${v.map(p => `<button class="rb" data-verv="${E(p.id)}"><img src="${E(src(p))}" alt=""><span><b>${E(p.name)}</b><span class="soft">${REDEN[p.verv.reden]}</span></span><strong>Suggesties</strong></button>`).join('')}${g.map(p => `<div class="rb"><img src="${E(src(p))}" alt=""><span><b>${E(p.name)}: nog goed?</b><span class="soft">Al ${p.worn.length}x gedragen</span></span><span class="btns"><button class="line klein" data-goed="${E(p.id)}">Nog goed</button><button class="line klein" data-verv="${E(p.id)}">Vervang</button></span></div>`).join('')}</div>` : '';
}
function prijzen() {
  const l = st.S.items.filter(p => p.price == null);
  const s = sheet(`<h2>Prijzen invullen</h2><p class="soft">Schat gerust. Wat je leeg laat, telt niet mee.</p><form><div class="nl">${l.map(p => `<label class="nr pr"><img src="${E(src(p))}" alt=""><span>${E(p.name)}</span><input type="number" min="0" step="0.01" inputmode="decimal" data-p="${E(p.id)}" placeholder="€"></label>`).join('')}</div><button class="ink plak">Opslaan</button></form>`);
  s.onsubmit = e => { e.preventDefault(); let n = 0; for (const x of s.querySelectorAll('[data-p]')) if (x.value !== '') { by(x.dataset.p).price = Math.max(0, +x.value); n++; } if (n) gewijzigd(); sluit(); ververs(); toast(n ? `${n} ${n === 1 ? 'prijs' : 'prijzen'} opgeslagen` : 'Niets ingevuld'); };
}
/** Staat bewust dicht: alleen zichtbaar als je er zelf om vraagt. */
function tekenKoop() {
  const I = st.S.items, k = koopwaarde(I, KOOP), jas = I.some(p => p.cat === 'Jassen'), pick = [], c = {};
  for (const x of k.list.filter(x => x.v.cat !== 'Jassen' && x.n > 0)) if ((c[x.v.cat] = (c[x.v.cat] || 0) + 1) < 3) pick.push(x);
  const l = [...k.list.filter(x => x.v.cat === 'Jassen').slice(0, jas ? 1 : 2), ...pick.slice(0, 4)], gr = {};
  for (const p of I) if (SLOT[p.cat] === 'top') { const q = kleurgroep(p.color); gr[q] = (gr[q] || 0) + 1; } const [gn, gc] = Object.entries(gr).sort((a, b) => b[1] - a[1])[0] || [];
  const waarom = x => x.jas ? `Past over ${x.n} van je ${k.base} goede looks.${jas ? '' : ' Je hebt nog geen jas in je kast.'}` : { Schoenen: `Werkt met ${new Set(looks([...I, x.v], {}, x.v).filter(o => o.s >= GOED && o.broek).map(o => o.broek.id)).size} van je ${bySlot(I, 'broek').length} beschikbare broeken.`, Broeken: 'Deze kleur heb je nog niet als broek.', Truien: 'Brengt een nieuwe kleur in je kast.', Overhemden: 'Maakt je jeans en chino\'s meteen netter.' }[x.v.cat] || '';
  $('kpl').innerHTML = `<p style="margin:0 0 14px;max-width:58ch">Met wat nu beschikbaar is maak je ${k.base} goede looks. Zoveel zou één extra stuk toevoegen.${gc >= 4 ? ` Nog een bovenstuk in ${gn.toLowerCase()} heb je niet nodig, daar heb je er al ${gc} van.` : ''}</p>` + l.map(x => `<div class="buy"><svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="5" fill="#f1f0ee"/><g transform="translate(14 14) scale(.72)"><path d="${VORM[SLOT[x.v.cat]]}" fill="${x.v.hex}" stroke="#00000030" stroke-width="1.500" stroke-linejoin="round"/></g></svg><h3>${E(x.v.name)}</h3><div class="n">${x.jas ? '' : '+'}${x.n}<small>${x.jas ? 'looks' : 'nieuwe looks'}</small></div><p>${E(waarom(x))}</p><details><summary>Zoek bij winkels</summary><div class="shops">${x.v.cat === 'Schoenen' ? `<a target="_blank" rel="noopener" href="${E(stockx(x.v.sx || x.v.q))}">StockX</a>` : ''}${SHOPS.map(([t, f]) => `<a target="_blank" rel="noopener" href="${E(f(x.v.q))}">${E(t)}</a>`).join('')}</div></details></div>`).join('');
}
$('inzicht').addEventListener('click', e => { const s = e.target.closest('[data-style]'), b = e.target.closest('[data-it]'); const v = e.target.closest('[data-verv]'), g = e.target.closest('[data-goed]'), t = e.target.closest('[data-terug]');
  if (v) vervang(by(v.dataset.verv)); else if (g) { const p = by(g.dataset.goed); p.goedBij = p.worn.length; gewijzigd(); teken(); toast('Mooi, dan vraag ik het later nog eens'); }
  else if (t) { const p = st.S.archief.find(x => x.id === t.dataset.terug); st.S.archief = st.S.archief.filter(x => x !== p); delete p.gearchiveerd; st.S.items.unshift(p); telDragen(); gewijzigd(); teken(); toast('Terug in je kast'); }
  else if (s) style(by(s.dataset.style)); else if (b) detail(b.dataset.it); });
scherm.inzicht = teken;
