// Weer: Open-Meteo, met MET Norway als reserve. Steden zoeken in meerdere talen.
import { $, cap, day, st } from './kern.js';
export const om = 'https://api.open-meteo.com/v1/forecast?';
export const haal = async (u, ms = 6000) => { const r = await fetch(u, { signal: AbortSignal.timeout(ms) }); if (!r.ok) throw new Error(r.status); return r.json(); };
// Tweede bron: MET Norway, tot ongeveer 9 dagen vooruit
export async function met(lat, lon) {
  const t = (await haal(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${(+lat).toFixed(2)}&lon=${(+lon).toFixed(2)}`, 9000)).properties.timeseries, dagen = {};
  const voelt = d => { const T = d.air_temperature; return T + .33 * d.relative_humidity / 100 * 6.105 * Math.exp(17.27 * T / (237.7 + T)) - .7 * d.wind_speed - 4; };
  for (const x of t) { const k = day(new Date(x.time)), g = dagen[k] ||= { t: -99, mm: 0 }; g.t = Math.max(g.t, voelt(x.data.instant.details)); g.mm += (x.data.next_1_hours || x.data.next_6_hours)?.details?.precipitation_amount || 0; }
  // latere dagen zonder meting overdag geven een te lage temperatuur: weglaten
  const overdag = new Set(t.filter(x => { const u = new Date(x.time).getHours(); return u >= 10 && u <= 17; }).map(x => day(new Date(x.time)))); for (const k in dagen) if (k !== day() && !overdag.has(k)) delete dagen[k];
  return { nu: voelt(t[0].data.instant.details), dagen };
}
export const natheid = mm => mm >= 2 ? 60 : mm >= .5 ? 30 : 0;
/** Haalt het weer op; gebruikt het alleen als dezelfde persoon nog kijkt. */
export async function weer() {
  const { S, ik: van } = st, { n, lat, lon } = S.plaats; let W_ = null;
  if (S.weerHand) { $('wt').textContent = S.weerHand.temp + '°'; $('wx').textContent = `zelf ingesteld, ${S.weerHand.rain ? 'regen' : 'droog'}`; return; }
  try {
    try { const j = await haal(`${om}latitude=${lat}&longitude=${lon}&current=apparent_temperature&daily=precipitation_probability_max,apparent_temperature_max&timezone=auto&forecast_days=1`); W_ = { temp: (j.current.apparent_temperature + j.daily.apparent_temperature_max[0]) / 2, now: j.current.apparent_temperature, rain: j.daily.precipitation_probability_max[0] ?? 0 }; }
    catch { const m = await met(lat, lon), d = m.dagen[day()] || Object.values(m.dagen)[0]; W_ = { temp: (m.nu + d.t) / 2, now: m.nu, rain: natheid(d.mm), schat: true }; }
    if (van !== st.ik) return; const W = st.W = W_;
    $('wt').textContent = Math.round(W.now) + '°'; $('wx').textContent = `gevoel in ${n}, ${W.rain >= 50 ? (W.schat ? 'regen verwacht' : `${W.rain}% kans op regen`) : W.rain >= 20 ? 'misschien een bui' : 'droog'}`;
  } catch { if (van !== st.ik) return; st.W = null; $('wt').textContent = ''; $('wx').textContent = `${n}, geen weer beschikbaar`; }
}
/** @returns {{n:string, land:string, lat:number, lon:number}|null} */
export async function zoekPlaats(q) {
  for (const taal of ['nl', 'en', 'fr']) { // plaatsnamen verschillen per taal: Marrakesh, Marrakech
    const j = await haal(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=${taal}`, 9000), p = j.results?.[0];
    if (p) return { n: taal === 'nl' ? p.name : cap(q), land: p.country, lat: p.latitude, lon: p.longitude };
  }
  return null;
}
export const HAND = [['koud', 'Koud, rond 3°', 3], ['fris', 'Fris, rond 10°', 10], ['mild', 'Mild, rond 17°', 17], ['warm', 'Warm, rond 26°', 26]];
