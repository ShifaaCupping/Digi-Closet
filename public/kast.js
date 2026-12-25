// Kast: overzicht met filters, outfits, dagboek, kledingstuk bewerken en foto's toevoegen.
import { CATS, SLOT, STATUS, SEIZOEN, GELEGENHEID, KLEUREN, SOORT, REDEN, stockx } from './data.js';
import { looks, pieces, key, kleurVan, beschikbaar, GOED } from './stijl.js';
import { $, E, cap, day, datum, eur, st, by, src, ic, uid, opt, toast, sheet, sluit, scherm, nu, ga, ververs, versie, gewijzigd, draagLook, draagStuk, telDragen, cpw, laatst, kleurgroepen, normaliseer, ooit, kpk, gelegenheidVoor, bewaarFoto, wisFoto, archiveer } from './kern.js';
import { kaart, openLook, style, uitIds, naam, kies } from './passen.js';
import { verwerk, gokSoort } from './foto.js';
import { vervang } from './vervang.js';

/* ---------- cijfers ---------- */
let c_ = null, cv = -1, cs = null;
/** In hoeveel goede looks zit elk stuk? Telt alles mee, ook wat in de was ligt. */
export function reken() { if (cv !== versie() || cs !== st.S) { const n = {}; for (const o of looks(st.S.items.map(p => ({ ...p, status: 'ok' })), {})) { if (o.s < GOED) break; for (const p of pieces(o)) n[p.id] = (n[p.id] || 0) + 1; } c_ = n; cv = versie(); cs = st.S; } return c_; }

/* ---------- overzicht ---------- */
const NIEUW = { q: '', cat: '', kleur: '', seizoen: '', status: '', fav: false, sort: 'nieuw' };
let deel = 'stukken', F = { ...NIEUW };
export const herstelKast = () => { deel = 'stukken'; F = { ...NIEUW }; };
const SORT = { nieuw: 'Nieuwste eerst', lang: 'Langst niet gedragen', veel: 'Meest gedragen', cpw: 'Laagste kosten per keer', naam: 'Naam' };
export const badge = p => p.status === 'ok' ? p.verv ? '<span class="tg verv">Vervangen</span>' : '' : `<span class="tg ${p.status}">${p.status === 'uitgeleend' && p.note ? `Bij ${E(p.note)}` : p.status === 'stomerij' ? 'Stomerij' : STATUS[p.status]}</span>`;
export const tegel = (p, extra = '') => `<button class="it" data-it="${E(p.id)}"><span class="bx">${badge(p)}${p.fav ? `<span class="fv">${ic('hart')}</span>` : ''}<img class="${p.status === 'ok' ? '' : 'off'}" loading="lazy" src="${E(src(p))}" alt=""></span><b>${E(p.name)}</b>${extra}</button>`;
function gefilterd() {
  const w = F.q.toLowerCase().split(/\s+/).filter(Boolean);
  const l = st.S.items.filter(p => (!F.cat || p.cat === F.cat) && (!F.kleur || kleurgroepen(p.color).includes(F.kleur)) && (!F.seizoen || !p.season.length || p.season.includes(F.seizoen)) && (!F.status || (F.status === 'verv' ? p.verv : p.status === F.status)) && (!F.fav || p.fav) && w.every(x => [p.name, p.brand, p.color, p.cat, p.material, p.note, ...p.occ].join(' ').toLowerCase().includes(x)));
  const s = { lang: (a, b) => laatst(a) < laatst(b) ? -1 : laatst(a) > laatst(b) ? 1 : 0, veel: (a, b) => b.worn.length - a.worn.length, cpw: (a, b) => (a.worn.length ? cpw(a) ?? 1e9 : 1e9) - (b.worn.length ? cpw(b) ?? 1e9 : 1e9), naam: (a, b) => a.name.localeCompare(b.name, 'nl') }[F.sort];
  return s ? [...l].sort(s) : l;
}
function tekenRaster() {
  const l = gefilterd(), aan = Object.keys(NIEUW).some(k => k !== 'sort' && F[k] !== NIEUW[k]), was = st.S.items.filter(p => p.status === 'was').length;
  $('ras').innerHTML = `<div class="rasl"><span>${l.length === st.S.items.length ? `${l.length} stukken` : `${l.length} van ${st.S.items.length} stukken`}</span>${aan ? '<button data-a="wis">Filters wissen</button>' : ''}${was ? `<button data-a="schoon">Was is klaar (${was})</button>` : ''}</div>` +
    (l.length ? `<div class="gr">${l.map(p => tegel(p, `<span class="soft">${p.worn.length ? `${p.worn.length}x gedragen${p.price != null && kpk() ? `, ${eur(cpw(p))} per keer` : ''}` : p.brand ? E(p.brand) : 'Nog niet gedragen'}</span>`)).join('')}</div>` : st.S.items.length ? '<p class="niks">Niets gevonden met deze filters.</p>' : '<p class="niks">Je kast is nog leeg. Kies hierboven foto\'s of sleep ze op deze pagina.</p>');
}
const kies_ = (id, leeg, l) => `<select id="${id}" aria-label="${leeg}" class="${F[id.slice(2)] ? 'aan' : ''}">${opt([['', leeg], ...l.map(x => Array.isArray(x) ? x : [x, x])], F[id.slice(2)])}</select>`;
function teken() {
  const S = st.S, gr = new Set(S.items.flatMap(p => kleurgroepen(p.color)));
  $('kast').innerHTML = `<div class="pg" style="padding-bottom:14px"><div class="hd"><h2>Kast</h2><div class="btns"><label class="line file cam">Camera<input type="file" accept="image/*" capture="environment" id="cam"></label><label class="ink file">Foto's toevoegen<input type="file" accept="image/*" id="add" multiple></label></div></div>
  <div class="seg">${[['stukken', 'Stukken'], ['outfits', 'Outfits'], ['dagboek', 'Dagboek']].map(([k, t]) => `<button data-deel="${k}" aria-pressed="${deel === k}">${t}</button>`).join('')}</div></div>` +
  (deel === 'stukken' ? `<div class="fb"><div class="fbi"><input type="search" id="f_q" placeholder="Zoeken" aria-label="Zoeken in je kast" value="${E(F.q)}"><div class="fbs">${kies_('f_cat', 'Soort', CATS.filter(c => S.items.some(p => p.cat === c)))}${kies_('f_kleur', 'Kleur', [...KLEUREN.map(k => k[0]), 'Overig'].filter(k => gr.has(k)))}${kies_('f_seizoen', 'Seizoen', SEIZOEN)}${kies_('f_status', 'Status', [...Object.entries(STATUS), ['verv', 'Aan vervanging toe']])}<button id="f_fav" aria-pressed="${F.fav}">Favorieten</button><select id="f_sort" aria-label="Sorteren">${opt(Object.entries(SORT).filter(([k]) => k !== 'cpw' || kpk()), F.sort)}</select></div></div></div><div class="pg" id="ras" style="padding-top:12px"></div>`
  : `<div class="pg" style="padding-top:0">${deel === 'outfits' ? tekenOutfits() : tekenDagboek()}</div>`);
  if (deel === 'stukken') { tekenRaster(); $('f_q').oninput = e => { F.q = e.target.value; tekenRaster(); }; }
}
const tekenOutfits = () => { const l = st.S.outfits.map(o => [o, uitIds(o.ids)]).filter(x => x[1]);
  return l.length ? `<div class="gr">${l.map(([o, x]) => { const aan = st.S.wearLogs.some(w => w.date === day() && w.outfit === o.k), n = st.S.wearLogs.filter(w => w.outfit === o.k).length; return `<div class="of">${kaart(o.ids, o.name)}<button class="nm" data-noem="${E(o.id)}" aria-label="Naam wijzigen">${E(o.name || naam(x))}</button><span class="soft">${n ? `${n}x gedragen` : 'Nog niet gedragen'}</span><button class="line klein" data-draag="${E(o.id)}" aria-pressed="${aan}">${aan ? 'Vandaag aan' : 'Vandaag gedragen'}</button></div>`; }).join('')}</div>` : '<p class="niks">Nog geen outfits bewaard. Stel er een samen bij Passen en tik op het hart.</p>'; };
const tekenDagboek = () => { const d = {}; for (const w of st.S.wearLogs) (d[w.date] ||= []).push(w); const l = Object.keys(d).sort().reverse();
  return l.length ? l.map(k => `<div class="dag"><h3>${cap(datum(k, { weekday: 'long', day: 'numeric', month: 'long' }))}</h3><div class="gr">${d[k].map(w => `<div class="of">${(w.outfit && kaart(w.outfit.split('|').reduce((a, v, i) => ({ ...a, [['top', 'laag', 'broek', 'schoen'][i]]: v }), {}), '', ooit)) || (w.items.map(ooit).filter(Boolean).map(p => tegel(p)).join('')) || '<p>Verwijderd stuk</p>'}<button class="klein tekst" data-wegd="${E(w.id)}">Weghalen</button></div>`).join('')}</div></div>`).join('') : '<p class="niks">Tik op "Vandaag gedragen" bij een outfit of kledingstuk. Hier zie je dan wat je droeg.</p>'; };
$('kast').addEventListener('change', e => { const t = e.target, k = t.id.slice(2); if (t.id === 'add' || t.id === 'cam') { const l = [...t.files]; t.value = ''; return voegToe(l); } if (/^f_(cat|kleur|seizoen|status|sort)$/.test(t.id)) { F[k] = t.value; t.classList.toggle('aan', !!t.value && k !== 'sort'); tekenRaster(); } });
$('kast').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset, S = st.S;
  if (d.deel) { deel = d.deel; teken(); } else if (d.it) detail(d.it); else if (d.lk) openLook(d.lk);
  else if (b.id === 'f_fav') { F.fav = !F.fav; b.setAttribute('aria-pressed', F.fav); tekenRaster(); }
  else if (d.a === 'wis') { F = { ...NIEUW, sort: F.sort }; teken(); }
  else if (d.a === 'schoon') { for (const p of S.items) if (p.status === 'was') p.status = 'ok'; gewijzigd(); toast('Alles uit de was is weer beschikbaar'); tekenRaster(); }
  else if (d.draag) { const o = S.outfits.find(x => x.id === d.draag); toast(draagLook(o.k, pieces(uitIds(o.ids)).map(p => p.id)) ? 'Genoteerd voor vandaag' : 'Weer weggehaald'); teken(); }
  else if (d.wegd) { S.wearLogs = S.wearLogs.filter(w => w.id !== d.wegd); telDragen(); gewijzigd(); toast('Weggehaald uit je dagboek'); teken(); }
  else if (d.noem) { const o = S.outfits.find(x => x.id === d.noem); const s = sheet(`<h2>Outfit</h2><form><label>Naam<input id="o_n" maxlength="40" value="${E(o.name)}" placeholder="Bijv. Verjaardag"></label><button class="ink">Opslaan</button></form><button class="line" data-weg>Outfit verwijderen</button>`); s.onsubmit = e => { e.preventDefault(); o.name = $('o_n').value.trim(); gewijzigd(); sluit(); teken(); }; s.onclick = e => { if (e.target.closest('[data-weg]')) { S.outfits = S.outfits.filter(x => x !== o); gewijzigd(); sluit(); teken(); toast('Outfit verwijderd'); } }; }
});
{ // slepen op desktop: overal in de app
  let n = 0; const heeft = e => st.S && [...(e.dataTransfer?.types || [])].includes('Files'), uit = () => { n = 0; document.body.classList.remove('sleep'); };
  addEventListener('dragenter', e => { if (heeft(e)) { n++; document.body.classList.add('sleep'); } }); addEventListener('dragleave', e => { if (heeft(e) && --n <= 0) uit(); });
  addEventListener('dragover', e => { if (heeft(e)) e.preventDefault(); });
  addEventListener('drop', e => { if (!heeft(e)) return; e.preventDefault(); uit(); voegToe([...e.dataTransfer.files].filter(f => f.type.startsWith('image/'))); });
}

/* ---------- kledingstuk ---------- */
const vakjes = (id, l, aan) => `<div class="vk" id="${id}">${l.map(x => `<label><input type="checkbox" value="${x}" ${aan.includes(x) ? 'checked' : ''}><span>${x}</span></label>`).join('')}</div>`;
const gevinkt = id => [...document.querySelectorAll(`#${id} :checked`)].map(x => x.value);
const velden = p => `<label>Naam<input id="v_n" maxlength="60" required value="${E(p.name)}"></label><div class="two"><label>Soort<select id="v_c">${opt(CATS.map(c => [c, c]), p.cat)}</select></label><label>Merk<input id="v_b" maxlength="40" value="${E(p.brand)}"></label><label>Kleur(en)<input id="v_k" maxlength="40" value="${E(p.color)}"></label><label>Materiaal<input id="v_m" maxlength="40" value="${E(p.material)}" placeholder="Bijv. katoen, suède"></label><label>Aankoopprijs<input id="v_p" type="number" inputmode="decimal" min="0" step="0.01" value="${p.price ?? ''}"></label><label>Stijl<select id="v_f">${opt([[1, 'Sportief'], [2, 'Casual'], [3, 'Verzorgd'], [4, 'Formeel']], p.f)}</select></label><label>Warmte<select id="v_w">${opt([[1, 'Dun'], [2, 'Normaal'], [3, 'Warm'], [4, 'Erg warm'], [5, 'Winterjas']], p.w)}</select></label></div><fieldset><legend>Seizoen <span class="soft">(niets gekozen = hele jaar)</span></legend>${vakjes('v_s', SEIZOEN, p.season)}</fieldset><fieldset><legend>Gelegenheid</legend>${vakjes('v_o', GELEGENHEID, p.occ)}</fieldset>`;
export function detail(id) {
  const p = by(id); if (!p) return; const n = reken()[id] || 0, S = st.S, aan = S.wearLogs.some(l => l.date === day() && l.items.includes(id)), los = S.wearLogs.some(l => l.date === day() && !l.outfit && l.items[0] === id);
  const top = SLOT[p.cat] ? looks(S.items.map(x => x.id === id ? { ...x, status: 'ok' } : x), {}, p).slice(0, 60).filter((o, i, a) => a.findIndex(q => q.top.id === o.top.id && q.broek?.id === o.broek?.id) === i).slice(0, 6) : [];
  const s = sheet(`<div class="hero"><img src="${E(src(p))}" alt=""></div><div class="hd" style="margin:0;align-items:center"><h2 style="padding:0">${E(p.name)}</h2><button class="ico" data-a="fav" aria-label="Favoriet" aria-pressed="${p.fav}">${ic('hart')}</button></div>
  <div class="st ${kpk() ? '' : 'twee'}"><div><b>${p.worn.length}</b>keer gedragen</div>${kpk() ? `<div><b>${p.price != null && p.worn.length ? eur(cpw(p)) : '–'}</b>${p.price == null ? 'vul een prijs in' : 'per keer'}</div>` : ''}<div><b>${n}</b>goede looks</div></div>
  <div class="btns"><button class="ink" data-a="draag">${los ? 'Vandaag aan, haal weg' : aan ? 'Zit in je outfit van vandaag' : 'Vandaag gedragen'}</button>${SLOT[p.cat] ? '<button class="line" data-a="style">Style dit item</button>' : ''}</div>
  <button class="vvk" data-a="verv"><span><b>${p.verv ? 'Aan vervanging toe' : 'Aan vervanging toe?'}</b><span class="soft">${p.verv ? `${REDEN[p.verv.reden]}. Bekijk je suggesties` : 'Krijg suggesties voor een nieuw stuk'}</span></span>${ic('pijl')}</button>
  <h3>Status</h3><div class="chips" role="group" aria-label="Status">${Object.entries(STATUS).map(([k, t]) => `<button data-st="${k}" aria-pressed="${p.status === k}">${t}</button>`).join('')}</div>
  ${p.status === 'uitgeleend' || p.status === 'stomerij' ? `<div class="two"><label>${p.status === 'uitgeleend' ? 'Aan wie' : 'Waar'}<input id="n_t" maxlength="40" value="${E(p.note)}"></label><label>${p.status === 'uitgeleend' ? 'Sinds' : 'Ophalen op'}<input id="n_d" type="date" value="${E(p.noteDate)}"></label></div>` : ''}
  ${top.length ? `<h3>Beste looks hiermee</h3><div class="rowx">${top.map(o => kaart({ top: o.top.id, laag: o.laag?.id, broek: o.broek?.id, schoen: o.schoen.id })).join('')}</div>` : ''}
  <h3>Gegevens</h3><form>${velden(p)}<button class="ink">Opslaan</button></form><div class="btns"><label class="line file">Andere foto<input type="file" accept="image/*" id="v_i"></label>${p.sneaker ? `<a class="line" target="_blank" rel="noopener" href="${E(stockx(p.name))}">Waarde op StockX</a>` : ''}<button class="line" data-a="weg">Verwijderen</button></div>`);
  s.onsubmit = e => { e.preventDefault(); const cat = $('v_c').value, m = $('v_m').value.trim(); Object.assign(p, { name: $('v_n').value.trim() || 'Kledingstuk', cat, brand: $('v_b').value.trim(), color: $('v_k').value.trim().toLowerCase() || 'onbekend', material: m, suede: /su[eè]de|nubuck/i.test(m), price: $('v_p').value === '' ? null : Math.max(0, +$('v_p').value), f: +$('v_f').value, w: +$('v_w').value, season: gevinkt('v_s'), occ: gevinkt('v_o') }); gewijzigd(); sluit(); ververs(); toast('Opgeslagen'); };
  s.onchange = async e => { const t = e.target;
    if (t.id === 'n_t' || t.id === 'n_d') { p.note = $('n_t').value.trim(); p.noteDate = $('n_d').value; gewijzigd(); ververs(); toast('Opgeslagen'); }
    if (t.id === 'v_i' && t.files[0]) { try { await bewaarFoto(p, await verwerk(t.files[0])); gewijzigd(); detail(id); ververs(); } catch { toast('Deze foto kan niet geopend worden.'); } } };
  s.onclick = e => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
    if (b.dataset.lk) { sluit(); return openLook(b.dataset.lk); }
    if (b.dataset.st) { p.status = b.dataset.st; if (p.status === 'uitgeleend' || p.status === 'stomerij') p.noteDate = p.status === 'uitgeleend' ? day() : ''; else p.noteDate = ''; p.note = ''; gewijzigd(); ververs(); const y = $('dlg').scrollTop; detail(id); $('dlg').scrollTop = y; return toast(`${p.name}: ${STATUS[p.status].toLowerCase()}`); }
    if (a === 'fav') { p.fav = !p.fav; b.setAttribute('aria-pressed', p.fav); gewijzigd(); ververs(); }
    if (a === 'verv') return vervang(p);
    if (a === 'style') { if (beschikbaar(p)) sluit(); style(p); }
    if (a === 'draag') { if (aan && !los) return toast('Dit stuk telt vandaag al mee.'); toast(draagStuk(id) ? 'Genoteerd voor vandaag' : 'Weer weggehaald'); detail(id); ververs(); }
    if (a === 'weg') { if (b.textContent === 'Verwijderen') { b.textContent = 'Zeker weten? Tik nog eens'; return; } st.S.items = S.items.filter(x => x !== p); if (p.blob) wisFoto(p.blob); gewijzigd(); sluit(); ververs(); toast('Verwijderd'); } };
}

/* ---------- toevoegen ---------- */
const VERBUIG = { wit: 'witte', 'gebroken wit': 'gebroken witte', zwart: 'zwarte', grijs: 'grijze', lichtgrijs: 'lichtgrijze', blauw: 'blauwe', lichtblauw: 'lichtblauwe', groen: 'groene', bruin: 'bruine', donkerbruin: 'donkerbruine', rood: 'rode', geel: 'gele', paars: 'paarse' };
const autoNaam = (kleur, cat) => cap(`${SOORT[cat][1] ? kleur : VERBUIG[kleur] || kleur} ${SOORT[cat][0]}`);
let bezig = false;
/** Meerdere foto's in één keer: alles wordt vast ingevuld, jij controleert alleen naam en soort. */
export async function voegToe(fs, vervangt) {
  if (!fs.length) return; if (bezig) return toast('Er worden nog foto\'s verwerkt.'); bezig = true;
  const l = [], fout = []; let stop = false; const dicht = () => { stop = true; };
  sheet(`<h2>Foto's verwerken</h2><p id="vt" role="status"></p><span class="bar"><i id="vb" style="width:0"></i></span>`); $('dlg').addEventListener('close', dicht, { once: true });
  for (const [i, f] of fs.entries()) { if (stop) break; $('vt').textContent = `Foto ${i + 1} van ${fs.length}`; $('vb').style.width = `${i / fs.length * 100}%`; await new Promise(r => setTimeout(r));
    try { const r = await verwerk(f), cat = gokSoort(r), color = kleurVan(r.hex); l.push({ r, cat, color, naam: autoNaam(color, cat), u: URL.createObjectURL(r.blob) }); } catch { fout.push(f.name); } }
  $('dlg').removeEventListener('close', dicht); bezig = false; const op = () => l.forEach(x => URL.revokeObjectURL(x.u)); if (stop) return op();
  if (!l.length) { sluit(); return toast('Deze foto\'s kunnen niet geopend worden. Gebruik JPG of PNG.'); }
  const druk = l.filter(x => !x.r.schoon).length;
  const s = sheet(`<h2>${l.length === 1 ? 'Nieuw stuk' : `${l.length} nieuwe stukken`}</h2><p class="soft">Klopt de naam en de soort? De rest kun je later aanvullen.${druk ? ` Bij ${druk === 1 ? 'één foto' : `${druk} foto's`} was de achtergrond te druk om weg te halen. Een egale achtergrond werkt het best.` : ''}${fout.length ? ` Niet gelukt: ${E(fout.join(', '))}.` : ''}</p><form><div class="nl">${l.map((x, i) => `<div class="nr" data-i="${i}"><img src="${x.u}" alt=""><div><input id="b_n${i}" aria-label="Naam" maxlength="60" value="${E(x.naam)}"><div class="two"><select id="b_c${i}" aria-label="Soort">${opt(CATS.map(c => [c, c]), x.cat)}</select><input id="b_p${i}" type="number" min="0" step="0.01" inputmode="decimal" aria-label="Prijs" placeholder="Prijs"></div></div><button type="button" class="wg" data-rm="${i}" aria-label="Weghalen">${ic('weg')}</button></div>`).join('')}</div><button class="ink">In de kast</button></form>`);
  $('dlg').addEventListener('close', op, { once: true });
  s.onchange = e => { const m = /^b_c(\d+)$/.exec(e.target.id); if (m) { const x = l[m[1]], n = $('b_n' + m[1]); if (n.value === x.naam) n.value = x.naam = autoNaam(x.color, e.target.value); } };
  s.onclick = e => { const b = e.target.closest('[data-rm]'); if (b) { b.closest('.nr').remove(); if (!s.querySelector('.nr')) sluit(); } };
  s.onsubmit = async e => { e.preventDefault(); const knop = e.submitter || s.querySelector('.ink'); knop.disabled = true; let ok = 0;
    for (const r of [...s.querySelectorAll('.nr')].reverse()) { const i = r.dataset.i, x = l[i], cat = $('b_c' + i).value, d = SOORT[cat], pr = $('b_p' + i).value;
      const p = normaliseer({ id: uid(), name: $('b_n' + i).value.trim() || autoNaam(x.color, cat), cat, color: x.color, hex: x.r.hex, f: d[2], w: d[3], price: pr === '' ? null : +pr, sneaker: cat === 'Schoenen', at: Date.now() }); p.occ = gelegenheidVoor(p);
      try { await bewaarFoto(p, x.r); st.S.items.unshift(p); ok++; r.remove(); } catch { knop.disabled = false; if (ok) gewijzigd(); return toast('Opslaan lukt niet. Is er nog ruimte op je telefoon?'); } }
    if (vervangt && ok) archiveer(vervangt, st.S.items[0]); gewijzigd(); sluit(); if (!st.O) kies(true); deel = 'stukken'; F = { ...NIEUW }; ga('kast'); toast(vervangt ? `${vervangt.name} is vervangen` : ok === 1 ? 'Toegevoegd aan je kast' : `${ok} stukken toegevoegd`); };
}
scherm.kast = teken;
