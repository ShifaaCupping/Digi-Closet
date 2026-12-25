// Passen: outfit van vandaag, zelf samenstellen, bewaren, dragen, delen en vergeten stukken.
import { PAPER, SLOT, GELEGENHEID } from './data.js';
import { CONFIG } from './config.js';
import { looks, score, beter, bySlot, pieces, key, dE, plaats, beschikbaar, seizoenNu } from './stijl.js';
import { $, E, cap, day, st, by, src, ic, uid, stil, toast, sheet, sluit, ga, save, gewijzigd, draagLook, laatst, dagenGeleden, scherm } from './kern.js';

let seen = []; export const vergeetGezien = () => { seen = []; };
export const ctx = () => { const h = st.S.weerHand; return { occ: st.S.occ, today: new Date(), seizoen: seizoenNu(), temp: h ? h.temp : st.W?.temp, rain: h ? (h.rain ? 80 : 0) : st.W?.rain ?? 0, jas: st.S.items.some(p => p.cat === 'Jassen' && beschikbaar(p)) }; };
/** Stukken die passen bij de gekozen gelegenheid. */
export const kiesbaar = () => st.S.occ === 'Alles' ? st.S.items : st.S.items.filter(p => !p.occ.length || p.occ.includes(st.S.occ));

export function kies(eerste, must) {
  const l = looks(must ? st.S.items : kiesbaar(), ctx(), must); if (!l.length) { st.O = null; return teken(); }
  const top = l.filter(o => o.s >= l[0].s - 9).slice(0, 60), vers = top.filter(o => !seen.includes(key(o))), alle = vers.length ? vers : (seen = [], top), kaal = alle.filter(o => !o.laag);
  const pool = kaal.length && (eerste || st.O?.laag || Math.random() < .5) ? kaal : alle, vast = must || pool.every(o => o.top.id === st.O?.top.id);
  const seed = eerste ? [...day() + st.S.occ].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7) : Math.floor(Math.random() * 1e9);
  // niet steeds hetzelfde shirt: kies eerst een top, dan een look
  const ts = [...new Set(pool.map(o => o.top.id))].filter(t => eerste || vast || t !== st.O?.top.id), t = ts[seed % ts.length], m = pool.filter(o => o.top.id === t);
  st.O = m[(seed >>> 4) % m.length]; seen.push(key(st.O)); teken(true);
}
/** "Style dit item": beste look rond één stuk. */
export function style(p) { if (!beschikbaar(p)) return toast('Dit stuk is nu niet beschikbaar.'); if (!looks(st.S.items, {}, p).length) return toast('Hiervoor mist nog een top, broek of paar schoenen.'); seen = []; if (st.S.occ !== 'Alles' && !p.occ.includes(st.S.occ)) st.S.occ = 'Alles'; ga('passen'); kies(false, p); }

export const ids = o => ({ top: o.top.id, laag: o.laag?.id, broek: o.broek?.id, schoen: o.schoen.id });
export function uitIds(i, zoek = by) { const o = { top: zoek(i.top) || null, laag: i.laag && zoek(i.laag) || null, broek: i.broek && zoek(i.broek) || null, schoen: zoek(i.schoen) || null }; return o.top && o.schoen && (o.broek || SLOT[o.top.cat] === 'een') ? o : null; }
export const uitSleutel = k => { const [top, laag, broek, schoen] = String(k).split('|'); return uitIds({ top, laag, broek, schoen }); };
export const papier = o => { const l = (PAPER[st.S.kleur] || PAPER.rustig).map(c => [Math.min(...pieces(o).map(p => dE(c, p.hex))), c]).sort((a, b) => b[0] - a[0]), ok = l.filter(x => x[0] > 27), z = ok.length > 1 ? ok : l.slice(0, 3); return z[[...key(o)].reduce((a, c) => a * 33 + c.charCodeAt(0) >>> 0, 5) % z.length][1]; };
export const naam = o => !o.broek ? cap(o.top.name) : o.top.color === o.broek.color ? `Alles ${o.top.color}` : `${cap(o.top.color)} op ${o.broek.color}`;
/** Kleine outfitkaart; tikken opent de look. */
export function kaart(i, titel, zoek) { const o = uitIds(i, zoek); if (!o) return ''; return `<button class="lk" style="--c:${papier(o)}" data-lk="${E(key(o))}" aria-label="${E(titel || naam(o))}">${[[o.top, 't'], [o.broek, 'b'], [o.schoen, 's'], [o.laag, 'l']].filter(x => x[0]).map(([p, c]) => `<img class="${c}" src="${E(src(p))}" alt="" loading="lazy">`).join('')}<b>${score(o).s}</b></button>`; }
export function openLook(k) { const o = uitSleutel(k); if (!o) return toast('Een stuk van deze look is weg.'); st.O = o; ga('passen'); }
export const zetPapier = c => { document.documentElement.style.setProperty('--paper', c); document.querySelector('meta[name=theme-color]').content = c; };

export function teken(fris) {
  const { S, O } = st;
  if (O) for (const s of ['top', 'laag', 'broek', 'schoen']) if (O[s]) O[s] = by(O[s].id) || null;
  if (O && !(O.top && O.schoen && (O.broek || SLOT[O.top.cat] === 'een'))) { st.O = null; return kies(true); }
  $('occ').innerHTML = ['Alles', ...GELEGENHEID].map(k => `<button data-occ="${k}" aria-pressed="${k === S.occ}">${k}</button>`).join('');
  const volledig = ['top', 'broek', 'schoen'].every(s => bySlot(S.items, s).length) || (bySlot(S.items, 'een').length && bySlot(S.items, 'schoen').length);
  $('info').hidden = !O && !volledig; $('acts').hidden = $('tki').hidden = !O; tekenVergeten();
  if (!O) {
    zetPapier(CONFIG.achtergrond[S.kleur] || CONFIG.achtergrond.rustig); $('num').textContent = ''; $('lay').className = '';
    const bron = volledig ? kiesbaar() : S.items, mist = [['top', 'een top'], ['broek', 'een broek'], ['schoen', 'schoenen']].filter(([s]) => !bySlot(bron, s).length).map(x => x[1]);
    $('ttl').textContent = volledig ? `Geen look voor ${S.occ.toLowerCase()}` : ''; $('adv').innerHTML = '';
    $('lay').innerHTML = `<div class="leeg"><h2>${volledig ? 'Hier mist iets' : `Hoi ${E(CONFIG.naam)}`}</h2><p>${volledig ? `Er is nog niets beschikbaar dat bij ${S.occ.toLowerCase()} hoort: ${mist.join(' en ')}. Je past de gelegenheid aan bij het kledingstuk zelf.` : S.items.length ? `Voor een look mist nog ${mist.join(' en ')}, of het is nu niet beschikbaar.` : 'Je kast is nog leeg. Voeg een top, een broek en schoenen toe, dan maakt de app je eerste look.'}</p><button class="ink" id="vul">Naar mijn kast</button></div>`;
    $('vul').onclick = () => ga('kast'); return;
  }
  zetPapier(papier(O));
  const vk = [['top', 'top_', 'Bovenstuk'], ['laag', 'laag', 'Laag'], ['broek', 'broek', 'Broek'], ['schoen', 'schoen', 'Schoenen']];
  $('lay').className = (O.laag ? 'lg' : '') + (O.broek ? '' : ' een');
  $('lay').innerHTML = vk.map(([s, c, l]) => O[s] ? `<button class="pc ${c}" data-slot="${s}" aria-label="${l}: ${E(O[s].name)}. Tik om te wisselen"><img src="${E(src(O[s]))}" alt="" draggable="false"></button>` : '').join('') + (!O.laag && bySlot(S.items, 'laag').length ? `<button id="addl">${ic('plus')}Laag</button>` : '');
  const r = score(O, ctx()), b = beter(O, kiesbaar(), ctx()); $('num').textContent = r.s; $('ttl').textContent = naam(O);
  const uit = pieces(O).filter(p => !beschikbaar(p));
  $('adv').innerHTML = `<p>${uit.length ? `Let op: ${E(uit.map(p => p.name).join(' en '))} is nu niet beschikbaar. ` : ''}${r.n.slice(0, 2).map(x => E(x[1])).join(' ')}</p>` + (b ? `<button class="swap" id="swap">${b.p ? `<img src="${E(src(b.p))}" alt="">` : ''}<span>${b.p ? `Sterker met ${E(b.p.name)}` : 'Sterker zonder extra laag'}</span><b>+${b.d}</b></button>` : '');
  if (b) $('swap').onclick = () => { st.O = plaats(st.O, b.slot, b.p, S.items, ctx()); teken(); };
  if ($('addl')) $('addl').onclick = () => kiezer('laag');
  $('bw').innerHTML = ic('hart'); $('bw').setAttribute('aria-pressed', S.outfits.some(l => l.k === key(O))); $('sh').innerHTML = ic('deel');
  const vd = S.wearLogs.some(l => l.date === day() && l.outfit === key(O)); $('dr').textContent = vd ? 'Vandaag aan' : 'Vandaag gedragen'; $('dr').setAttribute('aria-pressed', vd);
  if (fris && !stil()) $('lay').querySelectorAll('.pc img').forEach((m, k) => m.animate([{ transform: `translateY(-46px) rotate(${k % 2 ? 5 : -5}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: k * 60, fill: 'backwards', easing: 'cubic-bezier(.2,.9,.3,1.1)' }));
}
function tekenVergeten() {
  const l = st.S.items.filter(p => SLOT[p.cat] && beschikbaar(p) && dagenGeleden(p) > 14).sort((a, b) => laatst(a) < laatst(b) ? -1 : laatst(a) > laatst(b) ? 1 : (b.fav - a.fav)).slice(0, 10);
  $('verg').hidden = l.length < 3;
  $('verg').innerHTML = `<div class="pg"><h2>Lang niet gedragen</h2><div class="rowx" style="margin-top:16px">${l.map(p => `<div class="it"><span class="bx"><img loading="lazy" src="${E(src(p))}" alt=""></span><b>${E(p.name)}</b><span class="soft">${laatst(p) ? `${dagenGeleden(p)} dagen geleden` : 'Nog nooit genoteerd'}</span><button class="line klein" data-style="${E(p.id)}" aria-label="Style ${E(p.name)}">Style dit item</button></div>`).join('')}</div></div>`;
}
$('verg').onclick = e => { const b = e.target.closest('[data-style]'); if (b) style(by(b.dataset.style)); };

function rij(slot) { return slot === 'top' ? [...bySlot(st.S.items, 'top'), ...bySlot(st.S.items, 'een')] : bySlot(st.S.items, slot); }
function wissel(slot, r) {
  const l = rij(slot), i = l.findIndex(p => p.id === st.O[slot]?.id); if (l.length < 2) return toast('Je hebt hier maar één beschikbaar stuk van.');
  const n = plaats(st.O, slot, l[(i + r + l.length) % l.length], st.S.items, ctx()); if (!n.broek && SLOT[n.top.cat] !== 'een') return toast('Er is geen broek beschikbaar.');
  st.O = n; teken(); if (!stil()) $('lay').querySelector(`[data-slot=${slot}] img`)?.animate([{ transform: `translateX(${r * 130}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.2,.9,.3,1.1)' });
}
function kiezer(slot) {
  const l = rij(slot).map(p => { const o = plaats(st.O, slot, p, st.S.items, ctx()); return { p, o, s: o.broek || SLOT[o.top.cat] === 'een' ? score(o, ctx()).s : 0 }; }).filter(x => x.s).sort((a, b) => b.s - a.s);
  sheet(`<h2>Wat past het best?</h2><div class="pick">${l.map(({ p, s }) => `<button class="it" data-pk="${E(p.id)}" aria-pressed="${st.O[slot]?.id === p.id}"><span class="bx"><img src="${E(src(p))}" alt=""><span class="sc">${s}</span></span>${E(p.name)}</button>`).join('')}</div>${slot === 'laag' && st.O.laag ? '<button class="line" data-pk="">Zonder laag</button>' : ''}`)
    .onclick = e => { const b = e.target.closest('[data-pk]'); if (!b) return; st.O = b.dataset.pk ? l.find(x => x.p.id === b.dataset.pk).o : { ...st.O, laag: null }; sluit(); teken(); };
}
{ // vegen, tikken en pijltjes
  let p = null; const L = $('lay');
  L.addEventListener('pointerdown', e => { const b = e.target.closest('.pc'); if (b) p = { b, x: e.clientX, d: 0, id: e.pointerId }; });
  addEventListener('pointermove', e => { if (!p || e.pointerId !== p.id) return; p.d = e.clientX - p.x; if (Math.abs(p.d) > 8) { p.m = 1; p.b.classList.add('drag'); p.b.firstChild.style.transform = `translateX(${p.d}px) rotate(${p.d / 28}deg)`; } });
  const los = e => { if (!p || e.pointerId !== p.id) return; const q = p; p = null; q.b.classList.remove('drag'); q.b.firstChild.style.transform = ''; if (q.m) { L.dataset.m = 1; setTimeout(() => delete L.dataset.m, 60); } if (e.type === 'pointerup' && Math.abs(q.d) > 46) wissel(q.b.dataset.slot, q.d < 0 ? 1 : -1); };
  addEventListener('pointerup', los); addEventListener('pointercancel', los);
  L.addEventListener('click', e => { const b = e.target.closest('.pc'); if (b && !L.dataset.m) kiezer(b.dataset.slot); });
  L.addEventListener('keydown', e => { const b = e.target.closest('.pc'), r = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (b && r) { const s = b.dataset.slot; wissel(s, r); L.querySelector(`[data-slot=${s}]`)?.focus(); } });
}
$('nw').onclick = () => kies();
$('occ').onclick = e => { const o = e.target.closest('[data-occ]')?.dataset.occ; if (o) { st.S.occ = o; seen = []; save(); kies(true); } };
$('bw').onclick = () => { const { S, O } = st; if (!O) return; const k = key(O), i = S.outfits.findIndex(l => l.k === k); if (i >= 0) { S.outfits.splice(i, 1); toast('Uit je outfits gehaald'); } else { S.outfits.unshift({ id: uid(), k, ids: ids(O), name: '', at: day() }); toast('Bewaard. Je vindt hem bij Kast, Outfits.'); } gewijzigd(); teken(); };
$('dr').onclick = () => { if (!st.O) return; toast(draagLook(key(st.O), pieces(st.O).map(p => p.id), true) ? 'Genoteerd. Je draagbeurten zijn bijgewerkt.' : 'Weer weggehaald'); teken(); };
$('sh').onclick = async () => {
  const { O } = st; if (!O) return; const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d'); x.fillStyle = papier(O); x.fillRect(0, 0, 1080, 1350);
  const im = async (p, X, Y, w, h) => { const m = new Image(); m.src = src(p); await m.decode(); const s = Math.min(w / m.naturalWidth, h / m.naturalHeight), W = m.naturalWidth * s, H = m.naturalHeight * s; x.shadowColor = '#0005'; x.shadowBlur = 22; x.shadowOffsetY = 18; x.drawImage(m, X + (w - W) / 2, Y + (h - H) / 2, W, H); x.shadowColor = 'transparent'; };
  try { x.fillStyle = '#ffffffb0'; x.font = '800 330px Archivo'; x.textAlign = 'right'; x.fillText($('num').textContent, 1040, 300); if (O.broek) await im(O.broek, 590, 200, 450, 940); if (O.laag) await im(O.laag, O.broek ? 20 : 560, O.broek ? 520 : 330, O.broek ? 540 : 480, 500); await im(O.top, 40, 60, 620, !O.broek ? 1000 : O.laag ? 580 : 680); await im(O.schoen, O.broek ? 50 : 500, 880, 560, 290); x.fillStyle = '#151413'; x.textAlign = 'left'; x.font = '800 84px Archivo'; x.fillText(naam(O), 50, 1290, 980);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)), f = new File([b], 'look.jpg', { type: 'image/jpeg' });
    if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'look.jpg'; a.click(); }
  } catch (e) { if (e?.name !== 'AbortError') toast('Delen lukt niet op dit toestel.'); }
};
scherm.passen = fris => st.O ? teken(fris) : kies(true);
