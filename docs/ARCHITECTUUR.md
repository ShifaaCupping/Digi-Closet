# Architectuur en datamodel

Paskamer is een statische web-app zonder framework en zonder build-stap. Cloudflare Workers serveert `public/`. Alle gegevens staan in IndexedDB op het toestel, per persoon. De app werkt offline via `sw.js`.

## Modules

| Bestand | Taak |
|---|---|
| `app.js` | Start, persoon kiezen, instellingen, weerkeuze, export en import, installeren |
| `kern.js` | Gedeelde staat (`st`), datamodel, migratie, opslag, draagbeurten, tabs en panelen |
| `passen.js` | Outfit van vandaag, samenstellen, bewaren, dragen, delen, vergeten stukken |
| `kast.js` | Overzicht en filters, outfits, dagboek, kledingstuk, batch-upload |
| `inzicht.js` | Waarde, kosten per keer, kleuren, stofvangers, koopadvies (dichtgeklapt) |
| `koffer.js` | Reizen, looks per dag, afvinklijst |
| `stijl.js` | Adviesmotor: kleur, netheid, seizoen, weer. Geen schermcode |
| `foto.js` | Verkleinen, achtergrond weg, bijsnijden, kleur meten, WebP |
| `weer.js` | Open-Meteo met MET Norway als reserve |
| `data.js` | Vaste lijsten en de startkast |

Elk scherm registreert zijn tekenfunctie in `scherm`. Wijzigingen gaan eerst naar `st.S` en het beeld, daarna op de achtergrond naar de opslag.

## Datamodel (versie 2)

Eén document per persoon: `state`, `state:ilias`, `state:ismail`. Foto's staan los als Blob onder `b...`.

```ts
type Kast = { v: 2; items: Item[]; outfits: Outfit[]; wearLogs: WearLog[]; trips: Trip[];
  plaats: { n: string; lat: number; lon: number }; occ: 'Alles' | Gelegenheid;
  weerHand: null | { k: string; temp: number; rain: boolean }; kleur: 'rustig' | 'kleurrijk' }

type Item = { id: string; name: string; cat: Soort; color: string; hex: string; brand: string; material: string;
  season: Seizoen[];          // leeg = hele jaar
  occ: Gelegenheid[];         // Casual, Werk, Sport, Feest
  price: number | null; f: 1|2|3|4 /* sportief..formeel */; w: 1|2|3|4|5 /* warmte */; fav: boolean;
  status: 'ok' | 'was' | 'stomerij' | 'uitgeleend' | 'besteld'; note: string; noteDate: string;
  img?: string; blob?: string }

type Outfit  = { id: string; k: string /* top|laag|broek|schoen */; ids: { top; laag?; broek?; schoen }; name: string; at: string }
type WearLog = { id: string; date: string /* JJJJ-MM-DD */; items: string[]; outfit: string | null; podium?: boolean }
type Trip    = { id: string; n: string; van: string; weer: string; dagen: { k; t: number | null; ids }[];
  lijst: { id: string; ok: boolean }[]; extra: { t: string; ok: boolean }[] }
```

- `worn` (draagdata per item) wordt altijd uit `wearLogs` berekend en niet opgeslagen. Eén stuk telt hooguit één keer per dag.
- Kosten per keer = `price / aantal draagbeurten`.
- Alleen `status: 'ok'` doet mee in suggesties.
- Jurken en Traditioneel (thobe) vervangen top en broek.
- `migreer()` zet versie 1 om. De oude versie blijft als `reserve-v1:<persoon>` bewaard.

## Uitbreiden

- **Synchroniseren tussen telefoons:** het model past op Cloudflare D1 (items, outfits, wear_logs, trips) en R2 (foto's). Daarvoor is echt inloggen nodig.
- **Import via webshoplink:** vraagt een Worker-route die de pagina ophaalt, want een browser mag dat niet zelf. Veel winkels blokkeren dit.
- **AI-achtergrondverwijdering:** vervang `verwijderAchtergrond()` in `foto.js`. Invoer en uitvoer blijven gelijk.
