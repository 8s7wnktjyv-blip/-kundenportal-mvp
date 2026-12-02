// Test des Baustellensprache-Parsers (ohne Browser): node tools/test_aufmass_sprache.js
require('../app/js/aufmass_sprache.js');
const P = globalThis.KAufmassSprache;
const fehler = [], ok = (b, w) => { console.log((b ? 'OK  ' : 'FEHLER ') + w); if (!b) fehler.push(w); };
const zeige = (p) => p ? `${p.menge} ${p.einheit}${p.text ? ' · ' + p.text : ''}` : 'nichts';

function pruef(text, menge, einheit, name) {
  const l = P.lesen(text), p = l[0];
  const gut = !!p && p.menge === menge && p.einheit === einheit && (name == null || p.text === name);
  ok(gut, `„${text}“ → ${menge} ${einheit}${name ? ' · ' + name : ''} (gelesen: ${zeige(p)}, ${l.length} Positionen)`);
}

// Flächen: Zahlwörter, „mal“, „komma“, Meter
pruef('Wand Küche drei zwanzig mal zwei fünfzig', 8, 'm²', 'Wandfläche Küche');
// „drei Meter zwanzig“ – Meter und Zentimeter getrennt gesprochen
pruef('Wand Küche drei Meter zwanzig mal zwei Meter fünfzig', 8, 'm²', 'Wandfläche Küche');
pruef('drei Meter zwanzig mal zwei Meter fünfzig', 8, 'm²');
pruef('Sockelleiste vier Meter fünfzig', 4.5, 'm');
pruef('Decke Bad zwei mal drei', 6, 'm²', 'Deckenfläche Bad');
pruef('Boden Wohnzimmer vier mal fünf', 20, 'm²', 'Bodenfläche Wohnzimmer');
pruef('drei mal vier', 12, 'm²');
pruef('vier mal fünf Meter', 20, 'm²');
pruef('1,23 mal 1,48 Meter', 1.82, 'm²');
pruef('3,20 mal 2,50', 8, 'm²');
pruef('Wand Küche 3,2 mal 2,5', 8, 'm²', 'Wandfläche Küche');
pruef('Decke zwei Komma fünf mal vier', 10, 'm²');
pruef('Boden drei mal drei Meter', 9, 'm²');
pruef('Wand Küche drei mal zwei Meter', 6, 'm²');
pruef('drei Komma fünf mal zwei', 7, 'm²');
pruef('zwei fünfzig mal drei', 7.5, 'm²');
pruef('zehn Quadratmeter Fliesen', 10, 'm²');
pruef('vier Quadratmeter', 4, 'm²');
pruef('Wand Bad zwei Komma drei mal drei Komma eins', 7.13, 'm²');
pruef('fünf mal sechs Meter Wand', 30, 'm²');
pruef('Raum Büro vier mal fünf', 20, 'm²');

// Stück: Steckdosen, Fenster, Türen
pruef('vier Steckdosen', 4, 'Stk.', 'Steckdose');
pruef('fünf Fenster', 5, 'Stk.', 'Fenster');
pruef('acht Stück Steckdosen', 8, 'Stk.', 'Steckdose');
pruef('zwei Türen', 2, 'Stk.', 'Tür');
pruef('vier Dosen', 4, 'Stk.', 'Dose');
pruef('drei Schalter', 3, 'Stk.');
pruef('sechs Heizkörper', 6, 'Stk.');
pruef('fünf Stück', 5, 'Stk.', 'Position');
pruef('dreißig Fenster', 30, 'Stk.', 'Fenster');
pruef('dreizehn Steckdosen', 13, 'Stk.', 'Steckdose');

// Längen: Meter, laufende Meter
pruef('zwölf Meter Leitung', 12, 'm', 'Leitung');
pruef('acht Meter Kabel', 8, 'm', 'Kabel');
pruef('drei Meter Rohr', 3, 'm', 'Rohr');
pruef('ein Meter Leitung', 1, 'm', 'Leitung');
pruef('zwanzig Meter Leitung', 20, 'm', 'Leitung');
pruef('dreißig Meter', 30, 'm');
pruef('fünfundzwanzig Meter', 25, 'm');
pruef('zweihundert Meter Kabel', 200, 'm', 'Kabel');
pruef('fünf Komma fünf Meter', 5.5, 'm');
pruef('7,5 Meter Fußleiste', 7.5, 'm');
pruef('sechs Meter Fußbodenleiste', 6, 'm');
pruef('9 Meter', 9, 'm');
pruef('vier laufende Meter Leiste', 4, 'm');
pruef('zweihundertfünfzig Meter Kabel', 250, 'm');

// Stunden
pruef('zwei Stunden', 2, 'h', 'Arbeitszeit');
pruef('eine Stunde', 1, 'h');
pruef('zwölf Stunden', 12, 'h');
pruef('2 Stunden Montage', 2, 'h', 'Arbeitszeit Montage');
pruef('1,5 Stunden', 1.5, 'h');
pruef('acht Stunden', 8, 'h');

// Rauminhalt
pruef('drei Kubikmeter Beton', 3, 'm³', 'Volumen');
pruef('drei mal zwei mal ein Meter', 6, 'm³');
pruef('zwei Kubikmeter', 2, 'm³');
pruef('vier mal fünf mal zwei', 40, 'm³');

// Mehrere Positionen in einem Satz
const zwei = P.lesen('acht Meter Leitung und vier Steckdosen');
ok(zwei.length === 2 && zwei[0].menge === 8 && zwei[0].einheit === 'm' && zwei[1].menge === 4 && zwei[1].einheit === 'Stk.', 'Zwei Positionen aus einem Satz: 8 m Leitung und 4 Stk. Steckdose (' + zwei.map(zeige).join(' | ') + ')');

// Vorschlag aus dem Katalog
const artikel = [
  { id: 'a1', typ: 'leistung', text: 'Steckdose Unterputz setzen', einheit: 'Stk.', preis: 32 },
  { id: 'a2', typ: 'leistung', text: 'Wandflächen streichen', einheit: 'm²', preis: 9.5 },
  { id: 'a3', typ: 'text', text: 'Steckdosen werden nach Aufmaß gesetzt', einheit: '', preis: 0 }
];
const v = P.vorschlag('vier Steckdosen', artikel);
ok(v.length === 1 && v[0].a.id === 'a1', 'Vorschlag: „vier Steckdosen“ → Katalog „Steckdose Unterputz setzen“ (' + v.map(x => x.a.text).join(' | ') + ')');
const v2 = P.vorschlag('Wand Küche drei zwanzig mal zwei fünfzig', artikel);
ok(v2.length === 1 && v2[0].a.id === 'a2', 'Vorschlag: Wandfläche → Katalog „Wandflächen streichen“');

// Zahlwörter einzeln
ok(P.zahl('drei') === 3 && P.zahl('zwölf') === 12 && P.zahl('fünfundzwanzig') === 25 && P.zahl('einhundertzwanzig') === 120 && P.zahl('1,5') === 1.5, 'Zahlwörter: drei 3, zwölf 12, fünfundzwanzig 25, einhundertzwanzig 120, 1,5 1.5');

console.log(fehler.length ? `\n${fehler.length} FEHLER` : '\nALLE PRÜFUNGEN BESTANDEN');
process.exit(fehler.length ? 1 : 0);
