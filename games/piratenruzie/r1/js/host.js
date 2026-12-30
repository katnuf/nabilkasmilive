// Wat de host van de finale en Telepathie ziet in het hostvenster (de kaart #hostkaart in index.html, die nooit op de stream komt).
// Alles gaat via de echte knoppen en regels van het spel; dit bestand laat alleen zien en geeft door.
export function maakHostkaart({ S, tele, verras, VONDST, NAAM, inst, doe }) {
  const $ = s => document.querySelector(s), kaart = $('#hostkaart'), team = [0, 1].map(i => { const e = $('#hkT' + i), [p, q] = e.querySelectorAll('p'), k = e.querySelector('div'), [goed, fout] = k.children; goed.onclick = () => doe.oordeel(i, true); fout.onclick = () => doe.oordeel(i, false); return { e, regels: [p, q], k, goed, fout }; });
  const zet = (e, x) => { x ??= ''; if (e.textContent !== x) e.textContent = x; }, zie = (e, a) => { if (e.hidden === !!a) e.hidden = !a; }, druk = (e, a) => { if (e.getAttribute('aria-pressed') !== String(!!a)) e.setAttribute('aria-pressed', !!a); };
  const [klein, groot, uitleg] = $('#hkNu').children, verder = $('#hkVerder'), mic = $('#hkMic'), over = $('#hkOver'), pauze = $('#hkPauze'), kist = $('#hkKist'), noten = n => `${n} ${n === 1 ? 'kokosnoot' : 'kokosnoten'}`;
  verder.onclick = () => $('#verder').click(); mic.onclick = () => $('#stil').click(); over.onclick = doe.over; pauze.onclick = doe.pauze;
  const kop = (a, b, c) => { zet(klein, a); zet(groot, b); zet(uitleg, c); }, regel = (p, a, b) => { zie(p, a || b); zet(p.children[0], a); zet(p.children[1], b); };

  function finale() {
    const I = inst(), f = S.fase, t = S.teams[S.aan], [r, k] = [t.rol, 1 - t.rol].map(j => I.namen[S.aan * 2 + j]), duo = NAAM[S.aan];
    kop('', S.pauze ? 'Pauze' : f === 'eindfilm' || f === 'einde' ? `${NAAM[S.win]} winnen` : `${duo} schieten`, S.pauze ? 'Alles staat stil, ook de tijd.' : f === 'kist' || f === 'gevolg' ? 'De schatkist gaat open.' : f === 'donder' ? 'Ze raakten de meeuw.' : f === 'vlucht' ? 'De kokosnoot vliegt.' : f === 'eindfilm' || f === 'einde' ? '' : `${r} richt, ${k} trekt.`);
    S.teams.forEach((q, i) => { const T = team[i], v = VONDST[q.vlg]; regel(T.regels[0], noten(q.noten), `over. ${q.stuk} van ${I.treffers} keer geraakt.`); regel(T.regels[1], '', v ? `Volgend schot: ${v.kop.toLowerCase()}.` : q.schild ? 'Zeepbel om de boot.' : ''); zie(T.k, false); });
    zie(kist, verras.aan()); zet(kist, $('#kistje span').textContent); zie(verder, false); zie(mic, false); zie(over, true); const o = !doe.kanOver(); if (over.disabled !== o) over.disabled = o;
  }
  function telepathie() {
    const I = inst(), st = tele.st, praat = st === 'oordeel', toon = st === 'onthul' || praat; if (!tele.q || st === 'slot' || st === 'klaar' || !st) { kop('', S.pauze ? 'Pauze' : 'Telepathie', S.pauze ? 'Alles staat stil.' : ''); team.forEach(T => zie(T.e, false)); [kist, verder, mic, over].forEach(e => zie(e, false)); return; }
    kop(`Vraag ${tele.nr + 1} van ${tele.n}`, tele.q.v, S.pauze ? 'Pauze. Alles staat stil, ook de tijd.' : st === 'vraag' ? 'Lees de vraag voor. De spelers staan stil.' : st === 'typ' ? 'Ze typen nu, zonder overleg.' : st === 'onthul' ? 'De papegaaien verklappen het.' : 'Klopt het? Keur goed of af en ga dan verder.');
    [0, 1].forEach(i => { const T = team[i]; zie(T.e, st !== 'vraag'); T.regels.forEach((p, j) => { const n = i * 2 + j; regel(p, `${I.namen[n]}: ${toon ? tele.ant[n] || 'niks' : tele.klaar[n] ? 'klaar' : 'typt nog'}`, ''); }); zie(T.k, praat); if (praat) { druk(T.goed, tele.goed[i]); druk(T.fout, !tele.goed[i]); } });
    zie(verder, st === 'vraag' || praat); zet(verder, $('#verder').textContent); zie(mic, st === 'vraag' || praat); zet(mic, $('#stil').textContent); zie(kist, false); zie(over, false);
  }
  return function toon() {
    const speelt = document.body.classList.contains('hud') && !document.body.classList.contains('start') || S.fase === 'einde' || S.fase === 'eindfilm', soort = !speelt ? '' : S.modus === 'finale' && S.teams.length ? 'Finale' : S.modus === 'tele' && S.fase !== 'teleklaar' ? 'Telepathie' : '';
    zie(kaart, soort); if (!soort) return; if (kaart.dataset.host !== soort) kaart.dataset.host = soort; team.forEach(T => zie(T.e, true)); zie(pauze, S.fase !== 'einde'); zet(pauze, S.pauze ? 'Verder spelen' : 'Pauze'); druk(pauze, S.pauze); soort === 'Finale' ? finale() : telepathie();
  };
}
