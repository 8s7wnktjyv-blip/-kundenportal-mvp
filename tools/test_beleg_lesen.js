// Test des Belegauslesens (K2), ohne Browser und ohne echte Belege:
// node tools/test_beleg_lesen.js – synthetische Beispiele, Trefferquote im Bericht.
require('../app/js/beleg_lesen.js');
const L = globalThis.KBelegLesen;
const fehler = [], ok = (b, w) => { console.log((b ? 'OK  ' : 'FEHLER ') + w); if (!b) fehler.push(w); };

const BEISPIELE = [
  { name: 'Großhandel, brutto aus Gesamtbetrag', text: [
    'Elektro Großhandel Süd GmbH',
    'Rechnung Nr. RE-2026-4471',
    'Rechnungsdatum: 12.11.2026',
    'Kabel NYM-J 3x1,5     100 m    0,65    65,00',
    'Steckdose Schuko       20 Stk   4,14    82,80',
    'Warenwert netto                147,80',
    'Umsatzsteuer 19 %               28,08',
    'Gesamtbetrag brutto            175,88'].join('\n'),
    erwartet: { lieferant: 'Elektro Großhandel Süd GmbH', nr: 'RE-2026-4471', datum: '2026-11-12', brutto: 175.88, netto: 147.8 } },
  { name: 'Baumarkt-Bon ohne Nettoangabe', text: [
    'Baumarkt Huber',
    'Kassenbon',
    'Datum 03.05.2026',
    'Farbe 10 l     39,95',
    'Summe          39,95'].join('\n'),
    erwartet: { lieferant: 'Baumarkt Huber', datum: '2026-05-03', brutto: 39.95, netto: 33.57 } },
  { name: 'Handwerksrechnung mit Warenwert', text: [
    'Malermeister Weber e.K.',
    'Beleg-Nr. 0815/2026',
    '04.02.2026',
    'Fassadenfarbe 25 kg   120,00',
    'Arbeitszeit 2 Std     128,00',
    'Zwischensumme         248,00',
    '19 % MwSt              47,12',
    'Zu zahlen             295,12'].join('\n'),
    erwartet: { lieferant: 'Malermeister Weber e.K.', nr: '0815/2026', datum: '2026-02-04', brutto: 295.12, netto: 248 } },
  { name: 'Kurzbon mit Rechnungsnummer', text: [
    'Hagebau Center',
    'Rechnungsnummer: 2026-0815',
    '16.06.2026',
    'Zement 25 kg       7,49',
    'Gesamt             7,49'].join('\n'),
    erwartet: { lieferant: 'Hagebau Center', nr: '2026-0815', datum: '2026-06-16', brutto: 7.49, netto: 6.29 } },
  { name: 'Sanitär mit Netto und Umsatzsteuer', text: [
    'Sanitär Nord GmbH',
    'Rechnung Nr. 77-2026',
    'Datum: 01.10.2026',
    'Summe netto        500,00',
    'Umsatzsteuer        95,00',
    'Gesamt             595,00'].join('\n'),
    erwartet: { lieferant: 'Sanitär Nord GmbH', nr: '77-2026', datum: '2026-10-01', brutto: 595, netto: 500 } },
  { name: 'Buchhandlung mit 7 %', text: [
    'Buchhandlung Leselust',
    'Rechnung Nr. 4711',
    '05.12.2026',
    'Buch                20,00',
    '7 % MwSt             1,40',
    'Gesamt              21,40'].join('\n'),
    erwartet: { lieferant: 'Buchhandlung Leselust', nr: '4711', datum: '2026-12-05', brutto: 21.4, netto: 20 } },
  { name: 'Tausenderpunkt und Netto', text: [
    'Dachdeckerei Sturm',
    'Rechnung Nr. 2026-77',
    '20.03.2026',
    'Dachziegel 1.200 Stk.',
    'Summe netto        1.440,00',
    'MwSt 19 %             273,60',
    'Endbetrag           1.713,60'].join('\n'),
    erwartet: { lieferant: 'Dachdeckerei Sturm', nr: '2026-77', datum: '2026-03-20', brutto: 1713.6, netto: 1440 } },
  { name: 'Kleinschreibung und m2', text: [
    'fliesen meyer',
    'rechnung nr. a-445',
    '09.09.2026',
    'fliesen 15 m2 12,90 193,50',
    'zu zahlen 193,50'].join('\n'),
    erwartet: { lieferant: 'fliesen meyer', nr: 'a-445', datum: '2026-09-09', brutto: 193.5, netto: 162.61 } },
  { name: 'Ohne Rechnungsnummer', text: [
    'Autohaus Blau',
    'Rechnung',
    '15.07.2026',
    'Inspektion          120,00',
    'Gesamt              142,80'].join('\n'),
    erwartet: { lieferant: 'Autohaus Blau', datum: '2026-07-15', brutto: 142.8, netto: 120 } },
  { name: 'Belegnummer und Betrag', text: [
    'Elektro Meier GmbH',
    'Reparatur',
    'Belegnummer 12-3456',
    '22.01.2026',
    'Steckdose tauschen      45,00',
    'Fahrtkosten             15,00',
    'Betrag                  60,00'].join('\n'),
    erwartet: { lieferant: 'Elektro Meier GmbH', nr: '12-3456', datum: '2026-01-22', brutto: 60, netto: 50.42 } }
];

let felder = 0, treffer = 0;
BEISPIELE.forEach((b, i) => {
  const e = L.erkennen(b.text), abw = [];
  Object.keys(b.erwartet).forEach((k) => {
    felder++;
    const soll = b.erwartet[k], ist = e[k];
    if (soll === ist) treffer++; else abw.push(k + ': erwartet ' + soll + ', gelesen ' + ist);
  });
  ok(abw.length === 0, (i + 1) + '. ' + b.name + (abw.length ? ' – ' + abw.join(' | ') : ''));
});

const auftraege = [
  { id: 'au1', nr: 'AU-2026-0007', titel: 'Badsanierung EG', status: 'in_arbeit' },
  { id: 'au2', nr: 'AU-2026-0011', titel: 'Fassade streichen', status: 'abgeschlossen' }
];
const v1 = L.auftragVorschlag('Arbeitszeit für Auftrag AU-2026-0007', auftraege);
ok(v1 && v1.auftrag.id === 'au1' && /Auftragsnummer/.test(v1.grund), 'Auftragsvorschlag über die Auftragsnummer');
const v2 = L.auftragVorschlag('Arbeiten an der Fassade', auftraege);
ok(v2 && v2.auftrag.id === 'au2', 'Auftragsvorschlag über die Leistung');
ok(L.auftragVorschlag('Sonstiges', [auftraege[0], { id: 'au3', nr: 'AU-3', titel: 'Anderes', status: 'in_arbeit' }]) === null, 'Ohne eindeutigen Auftrag kein Vorschlag');

const quote = Math.round(treffer / felder * 100);
console.log('\nTrefferquote: ' + treffer + ' von ' + felder + ' Feldern = ' + quote + ' % (' + BEISPIELE.length + ' synthetische Belege)');
ok(quote >= 80, 'Trefferquote mindestens 80 % (' + quote + ' %)');
console.log(fehler.length ? `\n${fehler.length} FEHLER` : '\nALLE PRÜFUNGEN BESTANDEN');
process.exit(fehler.length ? 1 : 0);
