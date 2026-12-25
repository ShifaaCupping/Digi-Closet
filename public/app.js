// Start van de app: openen, instellingen, reservekopie en installeren.
import { STATUS } from './data.js';
import { CONFIG } from './config.js';
import { $, E, day, st, opt, toast, sheet, sluit, ga, ververs, get, zetFoto, laadFoto, lees, migreer, telDragen, gewijzigd, save, cpw, laatst, kpk, kaal, nu } from './kern.js';
import { kies, vergeetGezien } from './passen.js';
import { herstelKast } from './kast.js';
import './inzicht.js';
import './koffer.js';
import { weer, zoekPlaats, HAND } from './weer.js';

/* ---------- openen ---------- */
async function begin() {
  try { st.S = await lees(); } catch { st.S = migreer(null); toast('Opslag is hier niet beschikbaar. Wijzigingen blijven niet bewaard.'); }
  await Promise.all([...st.S.items, ...st.S.archief].map(p => laadFoto(p).catch(() => {}))); telDragen();
  $('ik').textContent = CONFIG.naam; kies(true); ga('passen'); herweer();
}
const herweer = () => weer().then(() => { if (nu() === 'passen') kies(true); });

/* ---------- instellingen ---------- */
$('ik').onclick = () => {
  const s = sheet(`<h2>Instellingen</h2>${CONFIG.kostenSchakelaar ? `<label class="sw"><span><b>Kosten per keer dragen</b><span class="soft">Uit? Dan zie je ze nergens in de app.</span></span><input type="checkbox" role="switch" id="i_k" ${kpk() ? 'checked' : ''}></label>` : ''}
  <h3>Achtergrond</h3><div class="chips" role="group" aria-label="Achtergrond">${[['rustig', 'Rustig'], ['kleurrijk', 'Kleurrijk']].map(([k, t]) => `<button data-kleur="${k}" aria-pressed="${st.S.kleur === k}">${t}</button>`).join('')}</div>
  <h3>Je gegevens</h3><p class="soft">Je kast staat alleen op dit toestel en is van jou. Bewaar af en toe een kopie. Daarmee zet je hem ook over naar een andere telefoon.</p>
  <div class="btns"><button class="line" data-a="json">Kopie met foto's (JSON)</button><button class="line" data-a="csv">Lijst voor Excel (CSV)</button><label class="line file">Kopie terugzetten<input type="file" id="rs" accept=".json,application/json"></label></div>
  <h3>Mooie foto's maken</h3><p class="soft">Fotografeer elk stuk los, recht van voren, op een egale achtergrond. Nog strakker: stuur de foto met deze prompt naar ChatGPT.</p><div class="prm" id="prm" tabindex="0">${E(PROMPT)}</div><div><button class="line" data-a="prompt">Kopieer prompt</button></div>`);
  s.onchange = e => { if (e.target.id === 'rs') terug(e.target.files[0]); if (e.target.id === 'i_k') { st.S.kosten = e.target.checked; save(); herstelKast(); ververs(); toast(e.target.checked ? 'Kosten per keer staan aan' : 'Kosten per keer staan uit'); } };
  s.onclick = async e => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
    if (b.dataset.kleur) { st.S.kleur = b.dataset.kleur; save(); s.querySelectorAll('[data-kleur]').forEach(x => x.setAttribute('aria-pressed', x === b)); ververs(); }
    if (a === 'json') json(); if (a === 'csv') csv();
    if (a === 'prompt') { try { await navigator.clipboard.writeText(PROMPT); toast('Prompt gekopieerd'); } catch { getSelection().selectAllChildren($('prm')); toast('Prompt geselecteerd, kies Kopieer'); } } };
};
const PROMPT = `Maak van het kledingstuk op mijn foto een strakke productfoto voor een webshop.

Behoud exact het model, de pasvorm, de echte kleur, de stof en alle logo's, prints, knopen, ritsen, zakken en naden. Verzin niets erbij en laat niets weg.

Haal kreukels, hanger, handen en achtergrond weg. Leg het stuk plat en symmetrisch neer, recht van boven gefotografeerd.

Beeld: vierkant, egaal zuiver wit (#FFFFFF), geen schaduw, het hele stuk in beeld met ongeveer 8% ruimte rondom. Geen model, tekst of extra voorwerpen.

Broeken: volledige lengte, voorkant. Schoenen: één schoen van opzij.

Stuur ik meer foto's, maak dan per kledingstuk één aparte afbeelding in dezelfde stijl.`;
$('weer').onclick = () => {
  const h = st.S.weerHand, s = sheet(`<h2>Weer</h2><p>Het weer telt mee in je looks.</p><form><label>Bron<select id="w_b">${opt([['auto', 'Actueel weer in mijn stad'], ...HAND.map(x => [x[0], x[1]])], h ? h.k : 'auto')}</select></label><label id="w_sl" ${h ? 'hidden' : ''}>Stad<input id="w_s" value="${E(st.S.plaats.n)}" autocomplete="off"></label><label class="rg" id="w_rl" ${h ? '' : 'hidden'}><input type="checkbox" id="w_r" ${h?.rain ? 'checked' : ''}><span>Het regent</span></label><button class="ink">Opslaan</button></form>`);
  s.onchange = () => { const a = $('w_b').value === 'auto'; $('w_sl').hidden = !a; $('w_rl').hidden = a; };
  s.onsubmit = async e => { e.preventDefault(); const k = $('w_b').value, x = HAND.find(y => y[0] === k), n = $('w_s').value.trim();
    if (x) st.S.weerHand = { k, temp: x[2], rain: $('w_r').checked };
    else { try { if (n && n !== st.S.plaats.n) { const p = await zoekPlaats(n); if (!p) return toast('Deze stad vind ik niet.'); st.S.plaats = p; } st.S.weerHand = null; } catch { return toast('Zoeken lukt niet. Controleer je internet.'); } }
    save(); sluit(); vergeetGezien(); await herweer(); };
};

/* ---------- reservekopie ---------- */
async function geef(f) {
  try { if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) return await navigator.share({ files: [f] }); } catch (e) { if (e?.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
}
const alsUrl = b => new Promise((r, j) => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = j; f.readAsDataURL(b); });
async function json() { const foto = {}; for (const p of [...st.S.items, ...st.S.archief]) if (p.blob) { const b = await get(p.blob); if (b) foto[p.blob] = await alsUrl(b); }
  geef(new File([JSON.stringify({ app: 'paskamer', v: 2, gemaakt: new Date().toISOString(), S: kaal(), foto })], `paskamer-${CONFIG.id}-${day()}.json`, { type: 'application/json' })); }
function csv() {
  const n = v => v == null ? '' : String(Math.round(v * 100) / 100).replace('.', ','), q = v => { let s = String(v ?? ''); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const r = [['Naam', 'Soort', 'Kleur', 'Merk', 'Materiaal', 'Seizoen', 'Gelegenheid', 'Status', 'Notitie', 'Aankoopprijs', 'Keer gedragen', 'Laatst gedragen', ...(kpk() ? ['Kosten per keer'] : [])], ...st.S.items.map(p => [p.name, p.cat, p.color, p.brand, p.material, p.season.join(', ') || 'Hele jaar', p.occ.join(', '), STATUS[p.status], [p.note, p.noteDate].filter(Boolean).join(' '), n(p.price), p.worn.length, laatst(p), ...(kpk() ? [p.worn.length ? n(cpw(p)) : ''] : [])])];
  geef(new File(['\ufeff' + r.map(x => x.map(q).join(';')).join('\r\n')], `paskamer-${CONFIG.id}-${day()}.csv`, { type: 'text/csv' }));
}
async function terug(f) {
  if (!f) return; try { const j = JSON.parse(await f.text()); if (j.app !== 'paskamer' || !Array.isArray(j.S?.items)) throw 0;
    for (const [k, v] of Object.entries(j.foto || {})) if (/^b\w+$/.test(k) && /^data:image\/(webp|png|jpeg);base64,/.test(v)) await zetFoto(k, await (await fetch(v)).blob());
    st.S = migreer(j.S); st.O = null; telDragen(); gewijzigd(); sluit(); kies(true); ga('kast'); toast('Je kast is teruggezet');
  } catch { toast('Dit is geen geldige kopie.'); }
}

/* ---------- panelen, menu en installeren ---------- */
$('dx').onclick = sluit; $('dlg').onclick = e => { if (e.target === $('dlg')) sluit(); };
document.querySelector('nav').onclick = e => { const t = e.target.closest('[data-t]')?.dataset.t; if (t) ga(t); };
let vraag = null; const geinstalleerd = matchMedia('(display-mode:standalone)').matches || navigator.standalone; $('inst').hidden = !!geinstalleerd;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); vraag = e; }); addEventListener('appinstalled', () => { $('inst').hidden = true; toast('Paskamer staat op je startscherm'); });
$('inst').onclick = () => { if (vraag) { vraag.prompt(); vraag = null; return; } const ios = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  sheet(`<h2>Zet op je startscherm</h2><ol>${(ios ? ['Open deze pagina in Safari.', 'Tik op Deel (het vierkant met de pijl omhoog).', 'Kies "Zet op beginscherm" en tik op "Voeg toe".'] : ['Open deze pagina in Chrome.', 'Tik op het menu met de drie puntjes.', 'Kies "App installeren" of "Toevoegen aan startscherm".']).map(x => `<li>${x}</li>`).join('')}</ol><p>Doe dit voordat je veel toevoegt. ${ios ? 'Op een iPhone heeft de app op je startscherm een eigen opslag, los van Safari.' : ''}</p>`); };

await begin();
let dag = day(); document.addEventListener('visibilitychange', () => { if (!document.hidden && dag !== day()) { dag = day(); vergeetGezien(); herweer(); } });
navigator.storage?.persist?.(); if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
