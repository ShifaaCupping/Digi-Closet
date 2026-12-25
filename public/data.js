// Startkast. f = netheid 1-4, w = warmte 0-5
export const CATS = ['Shirts', 'Truien', 'Overhemden', 'Overshirts', 'Jassen', 'Broeken', 'Korte broeken', 'Rokken', 'Jurken', 'Traditioneel', 'Schoenen', 'Accessoires'];
// Plek in een outfit. 'een' = één lang stuk (jurk, thobe): vervangt top en broek.
export const SLOT = { Shirts: 'top', Truien: 'top', Overhemden: 'top', Overshirts: 'laag', Jassen: 'laag', Broeken: 'broek', 'Korte broeken': 'broek', Rokken: 'broek', Jurken: 'een', Traditioneel: 'een', Schoenen: 'schoen', Accessoires: null };
export const STATUS = { ok: 'Beschikbaar', was: 'In de was', stomerij: 'Stomerij of reparatie', uitgeleend: 'Uitgeleend', besteld: 'Besteld' };
export const SEIZOEN = ['Lente', 'Zomer', 'Herfst', 'Winter'];
export const GELEGENHEID = ['Casual', 'Werk', 'Sport', 'Feest'];
// Kleurgroepen voor filter en statistiek: [naam, herkenning, staal]
export const KLEUREN = [['Zwart en antraciet', /zwart|antraciet/, '#2b2b2d'], ['Grijs', /grijs|zilver/, '#a4a4a9'], ['Wit en crème', /wit|cr[eè]me|ecru/, '#efeae0'], ['Beige en bruin', /beige|taupe|camel|bruin|khaki|zand|cognac/, '#a88a6c'], ['Blauw', /blauw|navy|denim/, '#4c6784'], ['Groen', /groen|olijf/, '#6b7a55'], ['Rood en roze', /rood|bordeaux|roze/, '#b4545e'], ['Geel en oranje', /geel|oranje|goud/, '#e0a23c'], ['Paars', /paars|lila/, '#8a78b8']];
// Uitgangswaarden per soort: [enkelvoud, het-woord, netheid, warmte]
export const SOORT = { Shirts: ['shirt', 1, 2, 1], Truien: ['trui', 0, 2, 4], Overhemden: ['overhemd', 1, 3, 2], Overshirts: ['overshirt', 1, 2, 2], Jassen: ['jas', 0, 2, 5], Broeken: ['broek', 0, 2, 1], 'Korte broeken': ['korte broek', 0, 1, 1], Rokken: ['rok', 0, 2, 1], Jurken: ['jurk', 0, 3, 1], Traditioneel: ['thobe', 0, 3, 2], Schoenen: ['schoenen', 0, 2, 1], Accessoires: ['accessoire', 1, 2, 1] };
const i = (id, name, cat, color, hex, f, w, x = {}) => ({ id, name, cat, color, hex, f, w, img: `img/${id}.webp`, wash: false, ordered: false, price: null, worn: [], ...x });
export const START = [
  i('k01', 'Wit basic T-shirt', 'Shirts', 'wit', '#ececee', 2, 1),
  i('k02', 'Pickle & Pastrami T-shirt', 'Shirts', 'wit', '#ececef', 1, 1, { print: true }),
  i('k03', 'Wit oversized sweatshirt', 'Shirts', 'wit', '#e8e8ec', 1, 1),
  i('k04', 'Crème oversized sweatshirt', 'Shirts', 'crème', '#ebe6dc', 1, 1),
  i('k05', 'Taupe T-shirt', 'Shirts', 'taupe', '#958276', 2, 1),
  i('k06', 'Navy fijngebreid shirt', 'Shirts', 'navy', '#2c2f3e', 3, 2),
  i('k07', 'Zwart fijngebreid shirt', 'Shirts', 'zwart', '#1d1c1e', 3, 2),
  i('k08', 'Zwart overhemd korte mouw', 'Overhemden', 'zwart', '#1d1d1f', 3, 1, { summer: true }),
  i('k09', 'Crème henley', 'Truien', 'crème', '#e7ddcc', 2, 3),
  i('k10', 'Beige polo met rits', 'Truien', 'beige', '#e4d2b9', 3, 3),
  i('k11', 'Crème sweater halve rits', 'Truien', 'crème', '#ece0ce', 2, 4),
  i('k12', 'Grijze ribtrui halve rits', 'Truien', 'grijs', '#a4a4a9', 3, 4),
  i('k13', 'Antraciet sweater', 'Truien', 'antraciet', '#3e3d42', 2, 4),
  i('k14', 'Antraciet overshirt', 'Overshirts', 'antraciet', '#38383b', 2, 2),
  i('k15', 'Gebroken witte broek', 'Broeken', 'gebroken wit', '#e9e6e1', 3, 1),
  i('k16', 'Lichtroze chino', 'Broeken', 'lichtroze', '#e3d5cc', 3, 1),
  i('k17', 'Beige chino', 'Broeken', 'beige', '#c5b4a4', 3, 1),
  i('k18', 'Lichtblauwe jeans', 'Broeken', 'lichtblauw', '#91a3b8', 2, 1),
  i('k19', 'Blauwe rechte jeans', 'Broeken', 'blauw', '#435b71', 2, 1),
  i('k20', 'Antraciet rechte jeans', 'Broeken', 'antraciet', '#323235', 2, 1),
  i('k21', 'Zwarte washed jeans', 'Broeken', 'zwart', '#28282a', 2, 1),
  i('s1', 'Dior B30', 'Schoenen', 'grijs', '#6d6d6e', 1, 1, { ordered: true, sneaker: true }),
  i('s2', 'Jordan 1 Low Travis Scott Reverse Mocha', 'Schoenen', 'bruin', '#7a675a', 1, 1, { ordered: true, sneaker: true, suede: true }),
  i('s3', 'Mason Garments zwart', 'Schoenen', 'zwart', '#171617', 2, 1, { sneaker: true, suede: true }),
  i('s4', 'Yeezy Boost 700 Utility Black', 'Schoenen', 'zwart', '#434246', 1, 1, { sneaker: true }),
  i('s5', 'Yeezy 700 V2 Static', 'Schoenen', 'lichtgrijs', '#cccdcd', 1, 1, { sneaker: true }),
  i('s6', 'Donkerbruine loafers', 'Schoenen', 'donkerbruin', '#372422', 3, 1, { suede: true }),
];
// Mogelijke aankopen; de app rekent uit wat ze in deze kast opleveren.
const v = (name, cat, color, hex, f, w, q, shape, x = {}) => ({ id: 'v:' + name, name, cat, color, hex, f, w, q, shape, worn: [], ...x });
export const KOOP = [
  v('Donkerbruine suède jas', 'Jassen', 'donkerbruin', '#4a3226', 3, 4, 'suède jas bruin', 'jas', { suede: true }),
  v('Navy wollen jas', 'Jassen', 'navy', '#252b3d', 4, 5, 'wollen jas marineblauw', 'jas'),
  v('Zwarte puffer', 'Jassen', 'zwart', '#1c1c1e', 1, 5, 'pufferjas zwart', 'jas'),
  v('Olijfgroen fieldjacket', 'Jassen', 'olijf', '#5a5d43', 2, 4, 'field jacket groen', 'jas'),
  v('Lichtblauw oxford overhemd', 'Overhemden', 'lichtblauw', '#b5c9de', 3, 2, 'oxford overhemd lichtblauw', 'trui'),
  v('Wit overhemd', 'Overhemden', 'wit', '#f0f0ee', 4, 2, 'overhemd wit', 'trui'),
  v('Olijfgroene trui', 'Truien', 'olijf', '#5c6047', 2, 4, 'trui olijfgroen', 'trui'),
  v('Bordeaux fijngebreide trui', 'Truien', 'bordeaux', '#5a1f2b', 3, 3, 'fijngebreide trui bordeaux', 'trui'),
  v('Camel trui', 'Truien', 'camel', '#b08a60', 3, 4, 'trui camel', 'trui'),
  v('Donkerbruine broek', 'Broeken', 'donkerbruin', '#4b392f', 3, 1, 'broek donkerbruin', 'broek'),
  v('Grijze pantalon', 'Broeken', 'grijs', '#85868a', 4, 1, 'pantalon grijs', 'broek'),
  v('Olijfgroene chino', 'Broeken', 'olijf', '#6b6a4e', 2, 1, 'chino olijfgroen', 'broek'),
  v('Witte leren sneakers', 'Schoenen', 'wit', '#f1f0ec', 2, 1, 'leren sneakers wit', 'schoen', { sneaker: true, sx: 'white leather sneakers' }),
  v('Zwarte chelsea boots', 'Schoenen', 'zwart', '#1b1a1a', 3, 2, 'chelsea boots zwart', 'schoen', { sx: 'chelsea boots black' }),
  v('Donkerbruine chelsea boots', 'Schoenen', 'donkerbruin', '#46302a', 3, 2, 'chelsea boots bruin', 'schoen', { suede: true, sx: 'chelsea boots brown' }),
];
const g = d => q => `https://www.google.com/search?q=${encodeURIComponent('site:' + d + ' heren ' + q)}`;
export const SHOPS = [
  ['Zara', q => `https://www.zara.com/nl/nl/search?searchTerm=${encodeURIComponent(q)}&section=MAN`],
  ['H&M', q => `https://www2.hm.com/nl_nl/search-results.html?q=${encodeURIComponent(q + ' heren')}`],
  ['Mango', g('shop.mango.com/nl')],
  ['Zalando', q => `https://www.zalando.nl/heren/?q=${encodeURIComponent(q)}`],
  ['Massimo Dutti', g('massimodutti.com/nl')],
  ['COS', g('cos.com')],
  ['ARKET', g('arket.com')],
  ['Uniqlo', g('uniqlo.com/nl')],
];
export const stockx = q => `https://stockx.com/search?s=${encodeURIComponent(q)}`;
export const PAPER = { rustig: ['#d8d4cd', '#cfd5d8', '#cdd3cc', '#dccfc4', '#cdced8', '#d3cbbd'], kleurrijk: ['#e0644a', '#94c3e3', '#f1c851', '#7fc3a0', '#f2a9bf', '#f0934e', '#b9b0e6'] };

export const REDEN = { versleten: 'Versleten', kapot: 'Kapot', maat: 'Past niet meer', kleur: 'Verkeerde kleur' };
// Silhouetten voor suggesties, per plek in de outfit
export const VORM = { laag: 'M27 14 38 9h24l11 5 14 14 6 52-13 3-5-32v38H25V51l-5 32-13-3 6-52z M50 10v79', top: 'M30 15 40 10q10 7 20 0l10 5 16 14 6 46-12 3-6-26v35H26V52l-6 26-12-3 6-46z', broek: 'M30 8h40l8 84H57L50 34l-7 58H22z', schoen: 'M10 40q14 8 24-6l10 2q12 16 34 20 14 3 13 14H9q-3-16 1-30z M9 70h83v7H9z', een: 'M34 8q16 8 32 0l16 14-6 22-9-4 8 54H25l8-54-9 4-6-22z' };
// Kleuren om uit te kiezen bij "iets beters": [kleur, verbogen, hex, ook als jeans]
export const VARIANT = [['wit', 'witte', '#efefee'], ['crème', 'crème', '#ebe1d0'], ['beige', 'beige', '#cdb99c'], ['camel', 'camel', '#b08a60'], ['taupe', 'taupe', '#958276'], ['donkerbruin', 'donkerbruine', '#4a3226'], ['olijfgroen', 'olijfgroene', '#5c6047'], ['bordeaux', 'bordeaux', '#5a1f2b'], ['lichtblauw', 'lichtblauwe', '#a3b7cc', 1], ['blauw', 'blauwe', '#435b71', 1], ['navy', 'navy', '#2a2f40', 1], ['grijs', 'grijze', '#9a9a9f', 1], ['antraciet', 'antraciet', '#38383b', 1], ['zwart', 'zwarte', '#1d1d1f', 1]];
