import { START, KOOP, CATS, SLOT, SHOPS, PAPER, stockx } from './data.js';
import { OCC, looks, score, beter, koopwaarde, bySlot, pieces, key, dE, kleurVan, GOED } from './stijl.js';
const $ = i => document.getElementById(i), E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s, day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const nl = (d, o) => d.toLocaleDateString('nl-NL', o), uid = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const IC = { hart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.2 4.3 4.3 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z"/>', deel: '<path d="M12 15V4m0 0L8 8m4-4 4 4M5 12v7h14v-7"/>', plus: '<path d="M12 5v14M5 12h14"/>' };
const ic = n => `<svg class="i" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">${IC[n]}</svg>`;
let tt; const toast = t => { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 3200); };

/* opslag op het toestel */
const idb = new Promise((r, j) => { const q = indexedDB.open('paskamer', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); });
const tx = async (m, f) => { const d = await idb; return new Promise((r, j) => { const t = d.transaction('kv', m), q = f(t.objectStore('kv')); t.oncomplete = () => r(q?.result); t.onerror = t.onabort = () => j(t.error); }); };
const get = k => tx('readonly', s => s.get(k)), put = (k, v) => tx('readwrite', s => s.put(v, k)), del = k => tx('readwrite', s => s.delete(k));
// Ieder heeft een eigen kast op dit toestel. Ayman houdt de sleutel van voor de profielen.
const WIE = [{ id: 'ayman', n: 'Ayman', k: 'state', c: '#f1c851', start: START }, { id: 'ilias', n: 'Ilias', k: 'state:ilias', c: '#94c3e3', start: [] }, { id: 'ismail', n: 'Ismail', k: 'state:ismail', c: '#7fc3a0', start: [] }];
let ik = null;
const nieuweKast = w => ({ items: structuredClone(w.start), looks: [], log: {}, trip: null, plaats: { n: 'Den Haag', lat: 52.08, lon: 4.31 }, occ: 'Vandaag' });
let S = { ...nieuweKast(WIE[1]) };
const save = () => put(ik.k, S).catch(() => toast('Opslaan lukt niet. Is er nog ruimte op je telefoon?'));
const url = {}; const src = p => p.blob ? url[p.blob] || '' : p.img;
const by = id => S.items.find(p => p.id === id);

/* weer */
let W = null;
const om = 'https://api.open-meteo.com/v1/forecast?';
const haal = async (u, ms = 6000) => { const r = await fetch(u, { signal: AbortSignal.timeout(ms) }); if (!r.ok) throw new Error(r.status); return r.json(); };
// Tweede bron: MET Norway, tot ongeveer 9 dagen vooruit
async function met(lat, lon) {
  const t = (await haal(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${(+lat).toFixed(2)}&lon=${(+lon).toFixed(2)}`, 9000)).properties.timeseries, dagen = {};
  const voelt = d => { const T = d.air_temperature; return T + .33 * d.relative_humidity / 100 * 6.105 * Math.exp(17.27 * T / (237.7 + T)) - .7 * d.wind_speed - 4; };
  for (const x of t) { const k = day(new Date(x.time)), g = dagen[k] ||= { t: -99, mm: 0 }; g.t = Math.max(g.t, voelt(x.data.instant.details)); g.mm += (x.data.next_1_hours || x.data.next_6_hours)?.details?.precipitation_amount || 0; }
  // latere dagen zonder meting overdag geven een te lage temperatuur: weglaten
  const overdag = new Set(t.filter(x => { const u = new Date(x.time).getHours(); return u >= 10 && u <= 17; }).map(x => day(new Date(x.time)))); for (const k in dagen) if (k !== day() && !overdag.has(k)) delete dagen[k];
  return { nu: voelt(t[0].data.instant.details), dagen };
}
const natheid = mm => mm >= 2 ? 60 : mm >= .5 ? 30 : 0;
async function weer() {
  const { n, lat, lon } = S.plaats, van = ik; let W_ = null;
  try {
    try { const j = await haal(`${om}latitude=${lat}&longitude=${lon}&current=apparent_temperature&daily=precipitation_probability_max,apparent_temperature_max&timezone=auto&forecast_days=1`); W_ = { temp: (j.current.apparent_temperature + j.daily.apparent_temperature_max[0]) / 2, now: j.current.apparent_temperature, rain: j.daily.precipitation_probability_max[0] ?? 0 }; }
    catch { const m = await met(lat, lon), d = m.dagen[day()] || Object.values(m.dagen)[0]; W_ = { temp: (m.nu + d.t) / 2, now: m.nu, rain: natheid(d.mm), schat: true }; }
    if (van !== ik) return; W = W_;
    $('wt').textContent = Math.round(W.now) + '°'; $('wx').textContent = `gevoel in ${n}, ${W.rain >= 50 ? (W.schat ? 'regen verwacht' : `${W.rain}% kans op regen`) : W.rain >= 20 ? 'misschien een bui' : 'droog'}`;
  } catch { if (van !== ik) return; W = null; $('wt').textContent = ''; $('wx').textContent = `${n}, geen weer beschikbaar`; }
}
const ctx = () => ({ occ: S.occ, today: new Date(), temp: W?.temp, rain: W?.rain ?? 0, jas: S.items.some(p => p.cat === 'Jassen' && !p.ordered) });

/* passen */
let O = null, seen = [];
function kies(eerste) {
  const l = looks(S.items, ctx()); if (!l.length) { O = null; return tekenLook(); }
  const top = l.filter(o => o.s >= l[0].s - 9).slice(0, 60), vers = top.filter(o => !seen.includes(key(o))), pool0 = vers.length ? vers : (seen = [], top), geen = pool0.filter(o => !o.laag), pool = geen.length && (eerste || O?.laag || Math.random() < .5) ? geen : pool0;
  let seed = eerste ? [...day() + S.occ].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7) : Math.floor(Math.random() * 1e9);
  // niet steeds hetzelfde shirt: kies eerst een top, dan een look
  const ts = [...new Set(pool.map(o => o.top.id))].filter(t => eerste || pool.every(o => o.top.id === O?.top.id) || t !== O?.top.id), t = ts[seed % ts.length], m = pool.filter(o => o.top.id === t);
  O = m[(seed >>> 4) % m.length]; seen.push(key(O)); tekenLook(true);
}
const papier = o => { const l = PAPER.map(c => [Math.min(...pieces(o).map(p => dE(c, p.hex))), c]).sort((a, b) => b[0] - a[0]), ok = l.filter(x => x[0] > 27), z = ok.length > 1 ? ok : l.slice(0, 2); return z[[...key(o)].reduce((a, c) => a * 33 + c.charCodeAt(0) >>> 0, 5) % z.length][1]; };
const naam = o => o.top.color === o.broek.color ? `Alles ${o.top.color}` : `${cap(o.top.color)} op ${o.broek.color}`;
function tekenLook(fris) {
  $('occ').innerHTML = Object.keys(OCC).map(k => `<button data-occ="${k}" aria-pressed="${k === S.occ}">${k}</button>`).join('');
  $('info').hidden = !O;
  if (!O) { document.documentElement.style.setProperty('--paper', ik.c); $('num').textContent = ''; const mist = [['top', 'een top'], ['broek', 'een broek'], ['schoen', 'schoenen']].filter(([s]) => !bySlot(S.items, s).length).map(x => x[1]);
    $('lay').className = ''; $('lay').innerHTML = `<div class="leeg"><h2>Hoi ${E(ik.n)}</h2><p>${S.items.length ? `Voor je eerste look mist nog ${mist.join(' en ')}.` : 'Je kast is nog leeg. Voeg een top, een broek en schoenen toe, dan maakt de app je eerste look.'}</p><button class="ink" id="vul">Naar mijn kast</button></div>`; $('vul').onclick = () => tab('kast'); return; }
  const kleur = papier(O); document.documentElement.style.setProperty('--paper', kleur); document.querySelector('meta[name=theme-color]').content = kleur;
  const vk = [['top', 'top_', 'Bovenstuk'], ['laag', 'laag', 'Laag'], ['broek', 'broek', 'Broek'], ['schoen', 'schoen', 'Schoenen']];
  $('lay').className = O.laag ? 'lg' : '';
  $('lay').innerHTML = vk.map(([s, c, l]) => O[s] ? `<button class="pc ${c}" data-slot="${s}" aria-label="${l}: ${E(O[s].name)}. Tik om te wisselen"><img src="${E(src(O[s]))}" alt="" draggable="false"></button>` : '').join('') + (!O.laag && bySlot(S.items, 'laag').length ? `<button id="addl">${ic('plus')}Laag</button>` : '');
  const r = score(O, ctx()); $('num').textContent = r.s; $('ttl').textContent = naam(O);
  const b = beter(O, S.items, ctx());
  $('adv').innerHTML = `<p>${r.n.slice(0, 2).map(x => E(x[1])).join(' ')}</p>` + (b ? `<button class="swap" id="swap">${b.p ? `<img src="${E(src(b.p))}" alt="">` : ''}<span>${b.p ? `Sterker met ${E(b.p.name)}` : 'Sterker zonder extra laag'}</span><b>+${b.d}</b></button>` : '');
  if (b) $('swap').onclick = () => { O = { ...O, [b.slot]: b.p }; tekenLook(); };
  if ($('addl')) $('addl').onclick = () => kiezer('laag');
  const sv = S.looks.some(l => l.k === key(O)); $('bw').innerHTML = ic('hart'); $('bw').setAttribute('aria-pressed', sv); $('sh').innerHTML = ic('deel');
  const vd = S.log[day()]?.k === key(O); $('dr').textContent = vd ? 'Gekozen' : 'Draag ik';
  if (fris && !matchMedia('(prefers-reduced-motion:reduce)').matches) $('lay').querySelectorAll('.pc img').forEach((m, k) => m.animate([{ transform: `translateY(-46px) rotate(${k % 2 ? 5 : -5}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: k * 60, fill: 'backwards', easing: 'cubic-bezier(.2,.9,.3,1.1)' }));
}
function wissel(slot, r) { const l = bySlot(S.items, slot), i = l.findIndex(p => p.id === O[slot]?.id); if (l.length < 2) return toast('Je hebt hier maar één stuk van.'); O = { ...O, [slot]: l[(i + r + l.length) % l.length] }; tekenLook(); const m = $('lay').querySelector(`[data-slot=${slot}] img`); if (!matchMedia('(prefers-reduced-motion:reduce)').matches) m?.animate([{ transform: `translateX(${r * 130}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.2,.9,.3,1.1)' }); }
{ let p = null; const L = $('lay');
  L.addEventListener('pointerdown', e => { const b = e.target.closest('.pc'); if (b) p = { b, x: e.clientX, y: e.clientY, d: 0, id: e.pointerId }; });
  addEventListener('pointermove', e => { if (!p || e.pointerId !== p.id) return; p.d = e.clientX - p.x; if (Math.abs(p.d) > 8) { p.m = 1; p.b.classList.add('drag'); p.b.firstChild.style.transform = `translateX(${p.d}px) rotate(${p.d / 28}deg)`; } });
  const los = e => { if (!p || e.pointerId !== p.id) return; const q = p; p = null; q.b.classList.remove('drag'); q.b.firstChild.style.transform = ''; if (q.m) { L.dataset.m = 1; setTimeout(() => delete L.dataset.m, 60); } if (e.type === 'pointerup' && Math.abs(q.d) > 46) wissel(q.b.dataset.slot, q.d < 0 ? 1 : -1); };
  addEventListener('pointerup', los); addEventListener('pointercancel', los);
  L.addEventListener('click', e => { const b = e.target.closest('.pc'); if (b && !L.dataset.m) kiezer(b.dataset.slot); });
  L.addEventListener('keydown', e => { const b = e.target.closest('.pc'), r = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (b && r) { const s = b.dataset.slot; wissel(s, r); L.querySelector(`[data-slot=${s}]`)?.focus(); } }); }
function kiezer(slot) {
  const l = bySlot(S.items, slot).map(p => ({ p, s: score({ ...O, [slot]: p }, ctx()).s })).sort((a, b) => b.s - a.s);
  sheet(`<h2>Wat past het best?</h2><div class="pick">${l.map(({ p, s }) => `<button class="it" data-pk="${E(p.id)}" aria-pressed="${O[slot]?.id === p.id}"><span class="bx"><img src="${E(src(p))}" alt=""><span class="sc">${s}</span></span>${E(p.name)}</button>`).join('')}</div>${slot === 'laag' && O.laag ? '<button class="line" data-pk="">Zonder laag</button>' : ''}`);
  $('db').onclick = e => { const b = e.target.closest('[data-pk]'); if (!b) return; O = { ...O, [slot]: by(b.dataset.pk) || null }; $('dlg').close(); tekenLook(); };
}
$('nw').onclick = () => kies();
$('occ').onclick = e => { const o = e.target.closest('[data-occ]')?.dataset.occ; if (o) { S.occ = o; seen = []; save(); kies(true); } };
$('bw').onclick = () => { if (!O) return; const k = key(O), i = S.looks.findIndex(l => l.k === k); if (i >= 0) { S.looks.splice(i, 1); toast('Uit je looks gehaald'); } else { S.looks.unshift({ k, ids: { top: O.top.id, laag: O.laag?.id, broek: O.broek.id, schoen: O.schoen.id }, at: day() }); toast('Bewaard. Je vindt hem bij Kast, Looks.'); } save(); tekenLook(); };
$('dr').onclick = () => { if (!O) return; const d = day(), oud = S.log[d], weg = oud?.k === key(O); if (oud) for (const id of oud.ids) { const p = by(id); if (p) p.worn = p.worn.filter(x => x !== d); }
  if (weg) delete S.log[d]; else { S.log[d] = { k: key(O), ids: pieces(O).map(p => p.id) }; for (const p of pieces(O)) p.worn = [...p.worn, d]; toast('Genoteerd. Morgen krijg je iets anders.'); } save(); tekenLook(); };
$('sh').onclick = async () => {
  if (!O) return; const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d'); x.fillStyle = papier(O); x.fillRect(0, 0, 1080, 1350);
  const im = async (p, X, Y, w, h) => { const m = new Image(); m.src = src(p); await m.decode(); const s = Math.min(w / m.naturalWidth, h / m.naturalHeight), W = m.naturalWidth * s, H = m.naturalHeight * s; x.shadowColor = '#0005'; x.shadowBlur = 22; x.shadowOffsetY = 18; x.drawImage(m, X + (w - W) / 2, Y + (h - H) / 2, W, H); x.shadowColor = 'transparent'; };
  try { x.fillStyle = '#ffffffa0'; x.font = '800 330px Archivo'; x.textAlign = 'right'; x.fillText($('num').textContent, 1040, 300); await im(O.broek, 590, 200, 450, 940); if (O.laag) await im(O.laag, 20, 520, 540, 500); await im(O.top, 40, 60, 620, O.laag ? 580 : 680); await im(O.schoen, 50, 880, 560, 290); x.fillStyle = '#151413'; x.textAlign = 'left'; x.font = '800 84px Archivo'; x.fillText(naam(O), 50, 1290, 980);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)), f = new File([b], 'look.jpg', { type: 'image/jpeg' });
    if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'look.jpg'; a.click(); }
  } catch (e) { if (e?.name !== 'AbortError') toast('Delen lukt niet op dit toestel.'); }
};

/* sheet */
function sheet(h) { $('db').innerHTML = h; $('db').onclick = $('db').onsubmit = $('db').onchange = null; if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; }
$('dx').onclick = () => $('dlg').close(); $('dlg').onclick = e => { if (e.target === $('dlg')) $('dlg').close(); };

/* kast */
let kt = 'stukken', kf = '', cijfers = null;
const reken = () => cijfers ||= (() => { const alle = looks(S.items.map(p => ({ ...p, wash: false, ordered: false })), {}).filter(o => o.s >= GOED), n = {}; for (const o of alle) for (const p of pieces(o)) n[p.id] = (n[p.id] || 0) + 1; return n; })();
const vuil = () => { cijfers = null; save(); };
const kaart = l => { const o = { top: by(l.ids.top), laag: by(l.ids.laag), broek: by(l.ids.broek), schoen: by(l.ids.schoen) }; if (!o.top || !o.broek || !o.schoen) return ''; return `<button class="lk" style="--c:${papier(o)}" data-lk="${E(l.k)}" aria-label="${E(naam(o))}">${[o.top, o.broek, o.schoen, o.laag].filter(Boolean).map(p => `<img src="${E(src(p))}" alt="" loading="lazy">`).join('')}<b>${score(o).s}</b></button>`; };
function tekenKast() {
  const n = reken(), mx = Math.max(1, ...Object.values(n)), used = CATS.filter(c => S.items.some(p => p.cat === c));
  const l = S.items.filter(p => !kf || p.cat === kf);
  $('kast').innerHTML = `<div class="pg"><div class="hd"><h2>${S.items.length} stukken</h2><label class="ink file">Toevoegen<input type="file" accept="image/*" id="add" multiple></label></div>
  <div class="seg"><button data-kt="stukken" aria-pressed="${kt === 'stukken'}">Stukken</button><button data-kt="looks" aria-pressed="${kt === 'looks'}">Looks</button><button data-kt="log" aria-pressed="${kt === 'log'}">Dagboek</button></div>` +
  (kt === 'stukken' ? `<div class="chips" style="margin-top:14px">${['', ...used].map(c => `<button data-kf="${c}" aria-pressed="${c === kf}">${c || 'Alles'}</button>`).join('')}</div><div class="gr">${l.map(p => `<button class="it" data-it="${E(p.id)}">${p.ordered || p.wash ? `<span class="bx"><span class="tg">${p.ordered ? 'Besteld' : 'In de was'}</span><img class="off" loading="lazy" src="${E(src(p))}" alt=""></span>` : `<span class="bx"><img loading="lazy" src="${E(src(p))}" alt=""></span>`}<b>${E(p.name)}</b>${SLOT[p.cat] ? `<span class="soft">Past in ${n[p.id] || 0} looks</span><span class="bar"><i style="width:${(n[p.id] || 0) / mx * 100}%"></i></span>` : ''}</button>`).join('')}</div>`
  : kt === 'looks' ? (S.looks.length ? `<div class="gr">${S.looks.map(kaart).join('')}</div>` : '<p style="margin-top:20px">Nog geen looks bewaard. Tik bij Passen op het hart.</p>')
  : (Object.keys(S.log).length ? `<div class="gr">${Object.keys(S.log).sort().reverse().map(d => { const [t, la, b, s] = S.log[d].k.split('|'); return `<div>${kaart({ k: S.log[d].k, ids: { top: t, laag: la, broek: b, schoen: s } })}<p style="margin-top:6px;font-size:14px">${nl(new Date(d + 'T12:00'), { weekday: 'long', day: 'numeric', month: 'long' })}</p></div>`; }).join('')}</div>` : '<p style="margin-top:20px">Tik bij Passen op "Draag ik". Dan zie je hier wat je droeg en telt de app je draagbeurten.</p>')) +
  `<div class="blk"><h3>Zo maak je mooie foto's</h3><p class="soft">Fotografeer elk stuk los en recht van voren. Stuur de foto met deze prompt naar ChatGPT en voeg het resultaat hier toe. Je kunt meer foto's tegelijk kiezen.</p><div class="prm" id="prm" tabindex="0">${E(PROMPT)}</div><div><button class="line" id="cpr">Kopieer prompt</button></div></div><div class="blk"><h3>Reservekopie</h3><p class="soft">Je kast staat alleen op dit toestel. Bewaar af en toe een kopie of zet hem zo over naar een andere telefoon.</p><div class="btns"><button class="line" id="bk">Kopie opslaan</button><label class="line file">Kopie terugzetten<input type="file" id="rs" accept=".json,application/json"></label></div></div></div>`;
  $('add').onchange = e => nieuw([...e.target.files]); $('cpr').onclick = async () => { try { await navigator.clipboard.writeText(PROMPT); toast('Prompt gekopieerd'); } catch { getSelection().selectAllChildren($('prm')); toast('Prompt geselecteerd, kies Kopieer'); } }; $('bk').onclick = kopie; $('rs').onchange = e => terug(e.target.files[0]);
}
const open = k => { const [t, la, b, s] = k.split('|'); const o = { top: by(t), laag: by(la) || null, broek: by(b), schoen: by(s) }; if (o.top && o.broek && o.schoen) { O = o; tab('passen'); } };
$('kast').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.kt) { kt = d.kt; tekenKast(); } else if ('kf' in d) { kf = d.kf; tekenKast(); } else if (d.it) detail(d.it); else if (d.lk) open(d.lk); };
const opt = (l, v) => l.map(([k, t]) => `<option value="${k}" ${k == v ? 'selected' : ''}>${t}</option>`).join('');
const velden = p => `<label>Naam<input id="f-n" maxlength="60" required value="${E(p.name)}"></label><div class="two"><label>Soort<select id="f-c">${opt(CATS.map(c => [c, c]), p.cat)}</select></label><label>Kleur<input id="f-k" maxlength="24" value="${E(p.color)}"></label><label>Hoe netjes<select id="f-f">${opt([[1, 'Sportief'], [2, 'Casual'], [3, 'Verzorgd'], [4, 'Formeel']], p.f)}</select></label><label>Hoe warm<select id="f-w">${opt([[1, 'Dun'], [2, 'Normaal'], [3, 'Warm'], [4, 'Erg warm'], [5, 'Winterjas']], p.w)}</select></label><label>Prijs in euro<input id="f-p" type="number" inputmode="decimal" min="0" step="0.01" value="${p.price ?? ''}"></label><label>Materiaal<select id="f-s">${opt([['', 'Gewoon'], ['s', 'Suède']], p.suede ? 's' : '')}</select></label></div>`;
const lees = () => ({ name: $('f-n').value.trim() || 'Kledingstuk', cat: $('f-c').value, color: $('f-k').value.trim().toLowerCase() || 'onbekend', f: +$('f-f').value, w: +$('f-w').value, price: $('f-p').value === '' ? null : +$('f-p').value, suede: $('f-s').value === 's' });
function detail(id) {
  const p = by(id); if (!p) return; const n = reken()[id] || 0, eur = v => v.toLocaleString('nl-NL', { style: 'currency', currency: 'EUR' });
  const top = SLOT[p.cat] ? looks(S.items.map(x => x.id === id ? { ...x, wash: false, ordered: false } : x), {}, p).slice(0, 40).filter((o, i, a) => a.findIndex(q => q.top.id === o.top.id && q.broek.id === o.broek.id) === i).slice(0, 6) : [];
  sheet(`<div class="hero"><img src="${E(src(p))}" alt=""></div><h2 style="padding:0">${E(p.name)}</h2><div class="st"><div><b>${n}</b>goede looks</div><div><b>${p.worn.length}</b>keer gedragen</div><div><b>${p.price != null && p.worn.length ? eur(p.price / p.worn.length) : '–'}</b>per keer</div></div>
  <div class="btns"><button class="ink" data-a="was">${p.wash ? 'Weer schoon' : 'In de was'}</button><button class="line" data-a="bin">${p.ordered ? 'Is binnen' : 'Zet op besteld'}</button></div>
  ${top.length ? `<h3>Beste looks hiermee</h3><div class="rowx">${top.map(o => kaart({ k: key(o), ids: { top: o.top.id, laag: o.laag?.id, broek: o.broek.id, schoen: o.schoen.id } })).join('')}</div>` : ''}
  ${p.sneaker ? `<h3>Wat is dit paar nu waard?</h3><div class="shops" style="margin-top:-8px"><a target="_blank" rel="noopener" href="${E(stockx(p.name))}">Bekijk op StockX</a></div>` : ''}
  <h3>Gegevens</h3><form id="fm">${velden(p)}<button class="ink">Opslaan</button></form><div class="btns"><label class="line file">Andere foto<input type="file" accept="image/*" id="f-i"></label><button class="line" data-a="weg">Verwijderen</button></div>`);
  $('db').onsubmit = e => { e.preventDefault(); Object.assign(p, lees()); vuil(); $('dlg').close(); hertek(); toast('Opgeslagen'); };
  $('f-i').onchange = async e => { try { const r = await uitsnede(e.target.files[0]); const oud = p.blob; await zet(p, r); if (oud) { await del(oud); URL.revokeObjectURL(url[oud]); } vuil(); detail(id); tekenKast(); } catch { toast('Deze foto kan niet geopend worden.'); } };
  $('db').onclick = async e => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
    if (b.dataset.lk) { $('dlg').close(); return open(b.dataset.lk); }
    if (a === 'was') p.wash = !p.wash; else if (a === 'bin') p.ordered = !p.ordered; else if (a === 'weg') { if (b.textContent === 'Verwijderen') { b.textContent = 'Zeker weten? Tik nog eens'; return; } S.items = S.items.filter(x => x.id !== id); if (p.blob) del(p.blob); } else return;
    vuil(); $('dlg').close(); if (O && pieces(O).some(x => x.id === id)) kies(); hertek(); };
}
const hertek = () => { const t = document.body.dataset.tab; if (t === 'kast') tekenKast(); if (t === 'advies') tekenAdvies(); if (O) { for (const s of ['top', 'laag', 'broek', 'schoen']) if (O[s]) O[s] = by(O[s].id) || null; O.top && O.broek && O.schoen ? tekenLook() : kies(); } };

/* foto: achtergrond weghalen en kleur meten */
async function uitsnede(f) {
  const u = URL.createObjectURL(f), im = new Image(); im.src = u; try { await im.decode(); } finally { URL.revokeObjectURL(u); }
  const s = Math.min(1, 900 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.round(im.naturalWidth * s), h = Math.round(im.naturalHeight * s), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
  const D = x.getImageData(0, 0, w, h), d = D.data, N = w * h, rand = []; let alfa = 0; for (let i = 3; i < d.length; i += 40) if (d[i] < 200) alfa++;
  let schoon = alfa > N / 10 * .03;
  if (!schoon) {
    for (let i = 0; i < w; i += 4) rand.push(i, (h - 1) * w + i); for (let j = 0; j < h; j += 4) rand.push(j * w, j * w + w - 1);
    const med = k => { const a = rand.map(p => d[p * 4 + k]).sort((a, b) => a - b); return a[a.length >> 1]; }, m = [0, 1, 2].map(med), af = p => Math.max(Math.abs(d[p * 4] - m[0]), Math.abs(d[p * 4 + 1] - m[1]), Math.abs(d[p * 4 + 2] - m[2]));
    const egaal = rand.filter(p => af(p) < 26).length / rand.length > .9, tol = Math.min(...m) > 249 ? 4 : 20;
    if (egaal) {
      const bg = new Uint8Array(N), q = []; for (const p of rand) if (!bg[p] && af(p) <= tol) { bg[p] = 1; q.push(p); }
      while (q.length) { const p = q.pop(), X = p % w; for (const r of [X && p - 1, X < w - 1 && p + 1, p - w, p + w]) if (r > 0 && r < N && !bg[r] && af(r) <= tol) { bg[r] = 1; q.push(r); } }
      let k = 0; for (let p = 0; p < N; p++) k += bg[p];
      if (k > N * .08 && k < N * .95) { schoon = true; for (let p = 0; p < N; p++) { if (bg[p]) d[p * 4 + 3] = 0; else { const b = (bg[p - 1] || 0) + (bg[p + 1] || 0) + (bg[p - w] || 0) + (bg[p + w] || 0); if (b) d[p * 4 + 3] = b > 1 ? 0 : 120; } } x.putImageData(D, 0, 0); }
    }
  }
  let a = w, b = h, e = 0, g = 0; const ks = [[], [], []]; for (let p = 0; p < N; p++) if (d[p * 4 + 3] > 200) { const X = p % w, Y = p / w | 0; if (X < a) a = X; if (X > e) e = X; if (Y < b) b = Y; if (Y > g) g = Y; if (p % 7 === 0 && (schoon || (X > w * .3 && X < w * .7 && Y > h * .3 && Y < h * .7))) for (let k = 0; k < 3; k++) ks[k].push(d[p * 4 + k]); }
  if (e <= a) throw 0;
  const o = document.createElement('canvas'); o.width = e - a + 1; o.height = g - b + 1; o.getContext('2d').drawImage(c, a, b, o.width, o.height, 0, 0, o.width, o.height);
  const hex = '#' + ks.map(l => l.sort((a, b) => a - b)[l.length >> 1].toString(16).padStart(2, '0')).join('');
  return { hex, schoon, blob: await new Promise((r, j) => o.toBlob(z => z ? r(z) : j(0), schoon ? 'image/png' : 'image/jpeg', .88)) };
}
async function zet(p, r) { const k = 'b' + uid(); await put(k, r.blob); url[k] = URL.createObjectURL(r.blob); p.blob = k; p.hex = r.hex; }
const PROMPT = `Maak van het kledingstuk op mijn foto een strakke productfoto voor een webshop.

Behoud exact het model, de pasvorm, de echte kleur, de stof en alle logo's, prints, knopen, ritsen, zakken en naden. Verzin niets erbij en laat niets weg.

Haal kreukels, hanger, handen en achtergrond weg. Leg het stuk plat en symmetrisch neer, recht van boven gefotografeerd.

Beeld: vierkant, egaal zuiver wit (#FFFFFF), geen schaduw, het hele stuk in beeld met ongeveer 8% ruimte rondom. Geen model, tekst of extra voorwerpen.

Broeken: volledige lengte, voorkant. Schoenen: één schoen van opzij.

Stuur ik meer foto's, maak dan per kledingstuk één aparte afbeelding in dezelfde stijl.`;
async function nieuw(l) { for (const [i, f] of l.entries()) if (await stuk(f, l.length > 1 ? `Foto ${i + 1} van ${l.length}` : 'Nieuw in je kast') === 'stop') break; }
async function stuk(f, titel) { toast('Foto verwerken…'); let r; try { r = await uitsnede(f); } catch { return toast('Deze foto kan niet geopend worden. Gebruik JPG of PNG.'); }
  const k = kleurVan(r.hex), u = URL.createObjectURL(r.blob);
  sheet(`<div class="hero"><img src="${u}" alt=""></div><h2 style="padding:0">${titel}</h2>${r.schoon ? '' : '<p>De achtergrond is te druk om weg te halen. Met de foto van ChatGPT op wit wordt hij vrijstaand.</p>'}<form>${velden({ name: '', cat: kf || 'Shirts', color: k, f: 2, w: 2 })}<button class="ink">In de kast</button></form>`);
  return new Promise(klaar => { let ok = false; $('dlg').addEventListener('close', () => klaar(ok ? 'ok' : 'stop'), { once: true });
  $('db').onsubmit = async e => { e.preventDefault(); const p = { id: uid(), worn: [], wash: false, ordered: false, ...lees() }; p.sneaker = p.cat === 'Schoenen' && p.f < 3; try { await zet(p, r); } catch { return toast('Opslaan lukt niet. Is er nog ruimte op je telefoon?'); } S.items.unshift(p); if (!O) seen = []; vuil(); ok = true; $('dlg').close(); if (!O) kies(true); tekenKast(); toast('Toegevoegd. Hij doet meteen mee in je looks.'); }; });
}
const naarUrl = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
async function kopie() { const foto = {}; for (const p of S.items) if (p.blob) { const b = await get(p.blob); if (b) foto[p.blob] = await naarUrl(b); }
  const f = new File([JSON.stringify({ app: 'paskamer', S, foto })], `paskamer-${ik.id}-${day()}.json`, { type: 'application/json' });
  try { if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) return await navigator.share({ files: [f] }); } catch (e) { if (e?.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); }
async function terug(f) { try { const j = JSON.parse(await f.text()); if (j.app !== 'paskamer' || !Array.isArray(j.S?.items)) throw 0; for (const [k, v] of Object.entries(j.foto || {})) { const b = await (await fetch(v)).blob(); await put(k, b); url[k] = URL.createObjectURL(b); } S = { ...S, ...j.S }; vuil(); kies(true); tekenKast(); toast('Je kast is teruggezet'); } catch { toast('Dit is geen geldige kopie.'); } }

/* advies */
const VORM = { jas: 'M27 14 38 9h24l11 5 14 14 6 52-13 3-5-32v38H25V51l-5 32-13-3 6-52z M50 10v79', trui: 'M30 15 40 10q10 7 20 0l10 5 16 14 6 46-12 3-6-26v35H26V52l-6 26-12-3 6-46z', broek: 'M30 8h40l8 84H57L50 34l-7 58H22z', schoen: 'M10 40q14 8 24-6l10 2q12 16 34 20 14 3 13 14H9q-3-16 1-30z M9 70h83v7H9z' };
let koop = null;
function tekenAdvies() {
  if (!['top', 'broek', 'schoen'].every(s => bySlot(S.items, s).length)) { $('advies').innerHTML = '<div class="pg"><h2>Advies</h2><p style="margin:12px 0 18px;max-width:52ch">Zodra er een top, een broek en schoenen in je kast liggen, rekent de app uit wat je het best kunt bijkopen.</p><button class="ink" id="avk">Naar mijn kast</button></div>'; $('avk').onclick = () => tab('kast'); return; }
  koop = koopwaarde(S.items, KOOP); const L = [...S.items].filter(p => SLOT[p.cat]).sort((a, b) => parseInt(b.hex.slice(1, 3), 16) + parseInt(b.hex.slice(3, 5), 16) - parseInt(a.hex.slice(1, 3), 16) - parseInt(a.hex.slice(3, 5), 16));
  const heeftJas = S.items.some(p => p.cat === 'Jassen'), jas = koop.list.find(x => x.v.cat === 'Jassen'), rest = koop.list.filter(x => x.v.cat !== 'Jassen' && x.n > 0), pick = [], cats = {};
  for (const x of rest) if ((cats[x.v.cat] = (cats[x.v.cat] || 0) + 1) < 3) pick.push(x); const lijst = [...(jas ? koop.list.filter(x => x.v.cat === 'Jassen').slice(0, heeftJas ? 1 : 2) : []), ...pick.slice(0, 5)];
  const waarom = x => x.jas ? `Past over ${x.n} van je ${koop.base} looks.${heeftJas ? '' : ' Je hebt nog geen jas in je kast.'}` : { Schoenen: `Werkt met ${new Set(looks([...S.items, x.v], {}, x.v).filter(o => o.s >= GOED).map(o => o.broek.id)).size} van je ${bySlot(S.items, 'broek').length} broeken.`, Broeken: `Je hebt ${S.items.filter(p => p.cat === 'Broeken').length} broeken, maar deze kleur nog niet.`, Truien: 'Brengt een nieuwe kleur in je kast.', Overhemden: 'Tilt je jeans en chino\'s meteen een niveau op.' }[x.v.cat] || '';
  const stil = S.items.filter(p => SLOT[p.cat] && !p.ordered && !p.wash && (!p.worn.length || (Date.now() - new Date(p.worn.at(-1) + 'T12:00')) / 864e5 > 30)), n = reken();
  const groep = {}; for (const p of S.items) if (SLOT[p.cat] === 'top') { const g = /wit|crème|beige/.test(p.color) ? 'lichte tops' : /zwart|antraciet|navy/.test(p.color) ? 'donkere tops' : null; if (g) groep[g] = (groep[g] || 0) + 1; } const [gn, gc] = Object.entries(groep).sort((a, b) => b[1] - a[1])[0] || [];
  $('advies').innerHTML = `<div class="band"><div class="pg" style="padding-bottom:22px"><div class="big">${koop.base}</div><h3 style="margin-top:12px">goede looks met wat je nu hebt</h3><p style="margin-top:8px;max-width:52ch">Bestelde stukken en de was tellen niet mee.</p><div class="pal" role="img" aria-label="De kleuren van je kast van licht naar donker">${L.map(p => `<i style="background:${p.hex}"></i>`).join('')}</div></div></div>
  <div class="pg"><h2>Slim bijkopen</h2><p style="margin:10px 0 18px;max-width:58ch">Uitgerekend op jouw kast: hoeveel levert één nieuw stuk op? Prijzen en maten zie je bij de winkel.</p>
  ${lijst.map(x => `<div class="buy"><svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="5" fill="#efedeb"/><g transform="translate(14 14) scale(.72)"><path d="${VORM[x.v.shape]}" fill="${x.v.hex}" stroke="#00000030" stroke-width="1.500" stroke-linejoin="round"/></g></svg><h3>${E(x.v.name)}</h3><div class="n">${x.jas ? '' : '+'}${x.n}<small>${x.jas ? 'looks' : 'nieuwe looks'}</small></div><p>${E(waarom(x))}</p><div class="shops">${x.v.cat === 'Schoenen' ? `<a target="_blank" rel="noopener" href="${E(stockx(x.v.sx || x.v.q))}">StockX</a>` : ''}${SHOPS.map(([t, f]) => `<a target="_blank" rel="noopener" href="${E(f(x.v.q))}">${E(t)}</a>`).join('')}</div></div>`).join('')}
  ${gc >= 4 ? `<div class="blk"><h2>Even niet kopen</h2><p>Je hebt al ${gc} ${gn}. Een extra levert bijna niets nieuws op.</p></div>` : ''}
  ${stil.length ? `<div class="blk"><h2>Geef deze een kans</h2><p>De afgelopen dertig dagen niet genoteerd, terwijl ze goed combineren. Tik voor de beste looks.</p><div class="rowx">${stil.sort((a, b) => (n[b.id] || 0) - (n[a.id] || 0)).slice(0, 10).map(p => `<button class="it" data-it="${E(p.id)}"><span class="bx"><img loading="lazy" src="${E(src(p))}" alt=""></span><b>${E(p.name)}</b></button>`).join('')}</div></div>` : ''}</div>`;
}
$('advies').onclick = e => { const b = e.target.closest('[data-it]'); if (b) detail(b.dataset.it); };

/* koffer */
async function zoekPlaats(q) {
  for (const taal of ['nl', 'en', 'fr']) { // plaatsnamen verschillen per taal: Marrakesh, Marrakech
    const j = await haal(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=${taal}`, 9000), p = j.results?.[0];
    if (p) return { n: taal === 'nl' ? p.name : cap(q), land: p.country, lat: p.latitude, lon: p.longitude };
  }
  return null;
}
function tekenKoffer() {
  const t = S.trip, m = new Date(); m.setDate(m.getDate() + 7);
  $('koffer').innerHTML = `<div class="pg"><h2>${t ? E(t.n) : 'Waar ga je heen?'}</h2>${t ? `<p style="margin:10px 0 4px;max-width:58ch">${nl(new Date(t.van + 'T12:00'), { day: 'numeric', month: 'long' })}, ${t.dagen.length} ${t.dagen.length === 1 ? 'dag' : 'dagen'}. ${E(t.weer)}</p><div class="rowx" style="margin-top:16px">${t.dagen.map((d, i) => `<div>${kaart(d) || '<p>Een stuk van deze look is weg.</p>'}<p style="margin-top:6px;font-size:14px">Dag ${i + 1}${d.t != null ? `, ${d.t}°` : ''}</p></div>`).join('')}</div>
  <div class="blk"><h3>In je koffer</h3><p>${t.lijst.length} stukken, ${t.dagen.length} looks.</p><div>${t.lijst.map((x, i) => { const p = by(x.id); return p ? `<label class="ck"><input type="checkbox" id="c${i}" data-c="${i}" ${x.ok ? 'checked' : ''}><img src="${E(src(p))}" alt=""><span>${E(p.name)}</span></label>` : ''; }).join('')}${t.extra.map((x, i) => `<label class="ck x"><input type="checkbox" id="e${i}" data-e="${i}" ${x.ok ? 'checked' : ''}><span>${E(x.t)}</span></label>`).join('')}</div></div><h3 style="margin:40px 0 14px">Nieuwe reis</h3>` : '<p style="margin:10px 0 18px;max-width:56ch">De app kijkt naar het weer en kiest zo min mogelijk stukken die allemaal met elkaar combineren.</p>'}
  <form id="kf"><label>Stad<input id="k-s" required placeholder="Bijv. Marrakech" autocomplete="off"></label><div class="two"><label>Vertrek<input id="k-v" type="date" required value="${day(m)}"></label><label>Dagen<input id="k-d" type="number" inputmode="numeric" min="1" max="21" required value="4"></label></div><label>Soort reis<select id="k-o"><option>Vandaag</option><option>Relaxed</option><option>Netjes</option></select></label><button class="ink" id="k-b">Pak mijn koffer</button></form></div>`;
  $('k-o').options[0].textContent = 'Van alles wat';
  $('kf').onsubmit = async e => { e.preventDefault(); const b = $('k-b'); b.textContent = 'Weer opzoeken…'; b.disabled = true; try { await pak($('k-s').value.trim(), $('k-v').value, Math.min(21, Math.max(1, +$('k-d').value)), $('k-o').selectedIndex ? $('k-o').value : 'Vandaag'); } catch { toast('Zoeken lukt niet. Controleer je internet.'); } b.textContent = 'Pak mijn koffer'; b.disabled = false; };
}
async function pak(stad, van, n, occ) {
  const p = await zoekPlaats(stad); if (!p) return toast('Deze stad vind ik niet. Probeer een andere spelling.');
  const a = new Date(van + 'T12:00'), z = new Date(a); z.setDate(z.getDate() + n - 1); const dv = Math.round((z - new Date()) / 864e5); let T = [], R = [], tekst;
  const vraag = async (u, x, y) => { return (await haal(`${u}latitude=${p.lat}&longitude=${p.lon}&daily=apparent_temperature_max,${u === om ? 'precipitation_probability_max' : 'precipitation_sum'}&timezone=auto&start_date=${day(x)}&end_date=${day(y)}`, 9000)).daily; };
  if (dv <= 14 && a >= new Date(new Date().setHours(0, 0, 0, 0))) { let d; try { d = await vraag(om, a, z); T = d.apparent_temperature_max; R = d.precipitation_probability_max; }
    catch (e) { const m = await met(p.lat, p.lon); for (let i = 0; i < n; i++) { const q = new Date(a); q.setDate(q.getDate() + i); const g = m.dagen[day(q)]; if (!g) { if (!i) throw e; break; } T.push(g.t); R.push(natheid(g.mm)); } } tekst = `Verwacht: ${Math.round(Math.min(...T))} tot ${Math.round(Math.max(...T))}°${R.some(x => x >= 50) ? ', met kans op regen' : ', vooral droog'}.`; }
  else { const x = new Date(a), y = new Date(z); do { x.setFullYear(x.getFullYear() - 1); y.setFullYear(y.getFullYear() - 1); } while (y > new Date(Date.now() - 7 * 864e5)); const d = await vraag('https://archive-api.open-meteo.com/v1/archive?', x, y); T = d.apparent_temperature_max; R = d.precipitation_sum.map(v => v > 2 ? 60 : 10); tekst = `Voor een verwachting is het te vroeg. Een jaar eerder was het ${Math.round(Math.min(...T))} tot ${Math.round(Math.max(...T))}°.`; }
  // greedy: elke dag de beste look, met voorkeur voor wat al in de koffer zit
  const in_ = new Set(), tel = {}, dagen = [], maxB = Math.ceil(n / 3) + 1, items = S.items.filter(x => !x.ordered).map(x => ({ ...x, wash: false }));
  for (let i = 0; i < n; i++) { const c = { occ, temp: T[i] ?? T.at(-1), rain: R[i] ?? 0 }; let best, bs = -1e9;
    for (const o of looks(items, c)) { let s = o.s; const nb = [...in_].filter(id => SLOT[by(id).cat] === 'broek').length, ns = [...in_].filter(id => SLOT[by(id).cat] === 'schoen').length;
      if (!in_.has(o.broek.id)) s -= nb >= maxB ? 60 : i ? 9 : 0; if (!in_.has(o.schoen.id)) s -= ns >= 2 ? 80 : i ? 14 : 0; if (o.laag && !in_.has(o.laag.id)) s -= 5;
      s -= (tel[o.top.id] || 0) * 22 + (dagen.at(-1)?.ids.broek === o.broek.id ? 7 : 0) + (tel[key(o)] || 0) * 40; if (s > bs) { bs = s; best = o; } }
    if (!best) return toast('Er zijn te weinig stukken in je kast.'); for (const q of pieces(best)) in_.add(q.id); tel[best.top.id] = (tel[best.top.id] || 0) + 1; tel[key(best)] = 1; dagen.push({ k: key(best), t: T[i] != null ? Math.round(T[i]) : null, ids: { top: best.top.id, laag: best.laag?.id, broek: best.broek.id, schoen: best.schoen.id } }); }
  const koud = Math.min(...T) < 12, nat = R.some(x => x >= 50), orde = ['laag', 'top', 'broek', 'schoen'];
  S.trip = { n: p.n, van, weer: tekst, dagen, lijst: [...in_].sort((x, y) => orde.indexOf(SLOT[by(x).cat]) - orde.indexOf(SLOT[by(y).cat])).map(id => ({ id, ok: false })), extra: [`${n + 1}x ondergoed`, `${n + 1}x sokken`, 'Slaapkleding', koud && 'Warme jas', nat && 'Paraplu', Math.max(...T) > 21 && 'Zonnebril', 'Oplader', 'Toilettas', 'Paspoort of ID'].filter(Boolean).map(t => ({ t, ok: false })) };
  save(); tekenKoffer(); scrollTo(0, 0);
}
$('koffer').onclick = e => { const b = e.target.closest('[data-lk]'); if (b) open(b.dataset.lk); };
$('koffer').onchange = e => { const d = e.target.dataset; if ('c' in d) S.trip.lijst[d.c].ok = e.target.checked; else if ('e' in d) S.trip.extra[d.e].ok = e.target.checked; else return; save(); };

/* plaats */
$('weer').onclick = () => { sheet(`<h2>Jouw stad</h2><p>Het weer daar telt mee in je looks.</p><form><label>Stad<input id="p-s" required value="${E(S.plaats.n)}" autocomplete="off"></label><button class="ink">Opslaan</button></form>`);
  $('db').onsubmit = async e => { e.preventDefault(); try { const p = await zoekPlaats($('p-s').value.trim()); if (!p) return toast('Deze stad vind ik niet.'); S.plaats = p; save(); $('dlg').close(); await weer(); kies(true); } catch { toast('Zoeken lukt niet. Controleer je internet.'); } }; };

/* installeren */
let prompt_ = null; const los = matchMedia('(display-mode:standalone)').matches || navigator.standalone; $('inst').hidden = los;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt_ = e; }); addEventListener('appinstalled', () => { $('inst').hidden = true; toast('Paskamer staat op je startscherm'); });
$('inst').onclick = async () => { if (prompt_) { prompt_.prompt(); prompt_ = null; return; } const ios = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  sheet(`<h2>Zet op je startscherm</h2><ol>${(ios ? ['Open deze pagina in Safari.', 'Tik op Deel (het vierkant met de pijl omhoog).', 'Kies "Zet op beginscherm" en tik op "Voeg toe".'] : ['Open deze pagina in Chrome.', 'Tik op het menu met de drie puntjes.', 'Kies "App installeren" of "Toevoegen aan startscherm".']).map(x => `<li>${x}</li>`).join('')}</ol><p>Doe dit voordat je veel toevoegt. ${ios ? 'Op een iPhone heeft de app op je startscherm een eigen opslag, los van Safari.' : ''}</p>`); };

/* tabs en start */
function tab(t) { document.body.dataset.tab = t; for (const s of ['passen', 'kast', 'advies', 'koffer']) $(s).hidden = s !== t; document.querySelectorAll('nav button').forEach(b => b.dataset.t === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); if (t === 'passen') O ? tekenLook(true) : kies(true); if (t === 'kast') tekenKast(); if (t === 'advies') tekenAdvies(); if (t === 'koffer') tekenKoffer(); scrollTo(0, 0); }
document.querySelector('nav').onclick = e => { const t = e.target.closest('[data-t]')?.dataset.t; if (t) tab(t); };
async function begin(w) {
  ik = w; S = nieuweKast(w); O = null; W = null; seen = []; cijfers = null; kt = 'stukken'; kf = '';
  try { const o = await get(w.k); if (o?.items) S = { ...S, ...o }; for (const p of S.items) if (p.blob && !url[p.blob]) { const b = await get(p.blob); if (b) url[p.blob] = URL.createObjectURL(b); } } catch { toast('Opslag is hier niet beschikbaar. Wijzigingen blijven niet bewaard.'); }
  $('ik').textContent = w.n; $('ik').setAttribute('aria-label', `${w.n}, wissel van persoon`); $('wt').textContent = '–°'; $('wx').textContent = 'Weer laden';
  document.body.classList.remove('kies'); kies(true); tab('passen'); weer().then(() => { if (W && ik === w) kies(true); });
}
async function wieBenJe() {
  document.body.classList.add('kies'); document.querySelector('meta[name=theme-color]').content = '#151413';
  const st = await Promise.all(WIE.map(async w => { try { const o = await get(w.k); return o?.items || w.start; } catch { return w.start; } })), los = [];
  for (const [k, l] of st.entries()) for (const s of ['broek', 'top']) { const p = l.filter(x => SLOT[x.cat] === s).at(s === 'broek' ? 3 : 0) || l.find(x => SLOT[x.cat] === s); if (p) { if (p.blob && !url[p.blob]) { const b = await get(p.blob); if (b) url[p.blob] = URL.createObjectURL(b); } (los[k] ||= []).push(p); } }
  $('wl').innerHTML = WIE.map((w, k) => `<button class="wp" style="--c:${w.c}" data-w="${k}"><i aria-hidden="true">${los[k] ? los[k].map(p => `<img src="${E(src(p))}" alt="">`).join('') : '<svg class="i" viewBox="0 0 100 60"><path d="M50 22v-5a6 6 0 1 0-6-6M50 22 12 48q-4 5 3 5h70q7 0 3-5z"/></svg>'}</i><b>${w.n}</b><span>${st[k].length ? st[k].length === 1 ? '1 stuk' : `${st[k].length} stukken` : 'Begin je kast'}</span></button>`).join('');
}
$('wl').onclick = e => { const b = e.target.closest('[data-w]'); if (b) begin(WIE[b.dataset.w]); };
$('ik').onclick = () => { $('toast').classList.remove('on'); wieBenJe(); };
await wieBenJe();
let laatst = day(); document.addEventListener('visibilitychange', () => { if (ik && !document.hidden && laatst !== day()) { laatst = day(); seen = []; weer().then(() => kies(true)); } });
navigator.storage?.persist?.(); if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
