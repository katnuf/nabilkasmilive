// DE HOSTBEDIENING. Weet niets van het 3D-beeld: leest alleen de ronde en stuurt opdrachten met stuur('woord', 2), stuur('vals'), ...
// Later kan dit bestand zo in een eigen venster draaien dat kijkers niet zien.
export const UITSLAG = { goed: 'Geraden', fout: 'Woord gezegd', open: 'Niet geraden' };
const el = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; if (x !== undefined) e.textContent = x; return e; };

export function maakHost(doos, stuur) {
  let r; const knop = (id, klas, toets, wat) => { const b = el('button', klas); b.id = id; b.append(el('span')); if (toets) b.append(el('kbd', '', toets)); b.onclick = () => stuur(wat()); return b; };
  const kop = el('h2', '', 'Hostbediening'); kop.append(el('small', '', 'Kijkers en spelers zien dit straks niet.'));
  const uitleg = el('p'); uitleg.id = 'huitleg'; const lijst = el('ol'); lijst.id = 'hwoorden'; const rijen = Array.from({ length: 5 }, (_, i) => { const li = el('li'), b = el('button'); b.append(el('span', 'uit'), el('span'), el('kbd', '', String(i + 1))); b.onclick = () => stuur('woord', i); li.append(b); lijst.append(li); return b; });
  const k = el('div'); k.id = 'hknop'; const verder = knop('hverder', 'groot', '', () => r.s.fase === 'klaar' ? 'start' : 'verder'), vals = knop('hvals', 'rand', 'Z', () => 'vals'), pauze = knop('hpauze', 'rand', 'Esc', () => 'pauze');
  vals.firstChild.textContent = 'Foute afdruk, ga door'; k.append(verder, vals, pauze); doos.append(kop, uitleg, lijst, k);

  return function toon(ronde) {
    r = ronde; const s = r.s, f = s.fase, dicht = f === 'klaar' || f === 'tel';
    uitleg.textContent = f === 'klaar' ? 'De woorden komen na 3, 2, 1.' : f === 'tel' ? 'Daar gaan we.' : s.kies ? 'Welk woord werd gezegd? Tik het aan.' : f === 'op' ? 'Klopt er iets niet? Tik op een woord.' : 'Tik een woord aan als het geraden is.';
    rijen.forEach((b, i) => { const w = r.kaart[i]; b.disabled = dicht || s.pauze || (s.kies && w.st !== 'open') || (f === 'reactie' && !s.kies); b.className = dicht ? 'dicht' : w.st + (s.kies && w.st === 'open' ? ' kies' : ''); b.children[0].className = 'uit ' + (dicht ? 'open' : w.st); b.children[1].textContent = dicht ? 'Woord ' + (i + 1) : w.woord; });
    vals.disabled = f !== 'reactie'; doos.classList.toggle('kanterug', f === 'reactie'); pauze.disabled = !['tel', 'speel', 'reactie'].includes(f); pauze.firstChild.textContent = s.pauze ? 'Verder' : 'Pauze';
    verder.hidden = f !== 'klaar' && f !== 'op'; verder.firstChild.textContent = f === 'klaar' ? 'Start de beurt' : r.laatste ? 'Naar de uitslag' : 'Volgende beurt';
  };
}
