// De openingsanimatie van ronde 4: een piraat wil iets verklappen en krijgt een tentakel voor zijn mond.
import { V3, tijd, rnd } from '../../basis/wereld.js?v=44';
import { speel, muziek } from '../../basis/geluid.js?v=44';

// scherm: { ballon(tekst, wie, duur, soort), titel(aan) }. wie: 0 t/m 3 = piraat, 'o' = octopus.
export function film(toneel, scherm, klaar) {
  const T = toneel, o = T.octo, P = (x, y, z) => T.plek(0, V3(x, y, z)), a = T.man(0), b = T.man(1); let t = 0, n = 0, uit = false;
  T.stand = 'film'; T.straks = []; T.praat = null; T.zetPraters(0); T.boten[1].man.forEach(m => m.doe('rust')); if (T.team !== 0) { T.boten[0].in.add(o.g); T.team = 0; } o.hoog = o.v = 0; o.wil = 0; o.alles('rust'); o.gezicht = 'blij'; T.kijkNaar = null;
  T.shot(P(1.15, 2.9, 0), 6.6, 5.2, .24, .12, { sprong: true, heel: true }); const st = T.w.cam.aspect < .75; if (st) T.shot(P(1.75, 2.7, 0), 5.3, 5.2, .24, .12, { sprong: true, heel: true }); muziek('film');
  const lijn = [ // samen ruim 4 tellen
    [0, () => { b.doe('kijk'); T.praat = a; scherm.ballon('Psst! Het woord is…', 0, 1.05); }],
    [.3, () => { T.bubbel(0); speel('bel'); o.wil = 1; o.gezicht = 'schalks'; o.zet(0, 'dreig'); T.kijkNaar = [-.6, -.1]; }],                       // de octopus komt boven
    [1.1, () => { T.praat = null; a.doe('vuur'); b.doe('rust'); scherm.ballon('Kaaaa…', 0, .5); T.shot(st ? P(1.9, 2.75, 0) : P(1.3, 2.95, 0), st ? 4.4 : 5.2, 4.3, .2, .1, { snel: 6, heel: true }); }],
    [1.55, () => { T.klap(0); b.doe('schrik'); speel('bonk'); speel('plons', .03); scherm.ballon('Mmmpf!', 0, 1.3, 'mmpf'); }],
    [2.2, () => { T.kijkNaar = [0, 0]; o.gezicht = 'lach'; b.doe('rust'); scherm.titel(true); speel('toeter'); T.shot(st ? P(1.7, 1.7, 0) : P(1.1, 2.2, 0), st ? 5.4 : 7.2, 5.8, .1, .12, { snel: 5, heel: true }); }],
    [4, () => stop()],
  ];
  function stop() { if (uit) return; uit = true; T.kijkNaar = null; T.straks = []; T.praat = null; scherm.titel(false); scherm.ballon(null); T.los(); klaar(); }
  return { update(dt) { t += dt; while (!uit && n < lijn.length && lijn[n][0] <= t) lijn[n++][1](); }, stop, get t() { return t; } };
}
