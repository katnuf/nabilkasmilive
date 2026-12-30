// Het regiepaneel van de host: alle knoppen. Het werkt op één blok (Rg), zodat dat later naar een los venster kan verhuizen.
import { euro } from './regels.js?v=43';
import { maak } from './delen.js?v=43';
import { DEAL } from './config.js?v=43';
import * as KLANK from './klank.js?v=43';
/* rij() geeft wie er kan spelen: [{ naam, uid }]. begin(wie) start met die speler, begin(null) nog een keer met dezelfde. */
export function maakRegie(Rg, { spel, toneel, rij, begin, klaar }) {
  const $ = id => Rg.querySelector('#' + id), alle = s => Rg.querySelectorAll(s), h = (t, m) => () => spel.host({ t, ...m }); let kK = '', rK = '', zeker = null, stand = { vorm: 'scene', host: 'gewoon' };
  const knop = (t, f, klas = '') => { const b = maak('button', 'knop ' + klas, t); b.type = 'button'; b.onclick = () => { b.blur(); KLANK.wek(); f(); }; return b; };
  const vraag = (k, f) => () => { if (zeker === k) { zeker = null; f(); } else { zeker = k; setTimeout(() => { if (zeker === k) { zeker = null; toon(); } }, 4000); } toon(); };
  const naarGetal = s => { const x = parseFloat(String(s).replace(/[^\d,]/g, '').replace(',', '.')); return x > 0 ? x : null; };
  function toon() {
    const v = spel.beeld(true), f = v.fase, L = [], b = (t, fn, k) => L.push([t, fn, k]); let t = 'Regie', u = '';
    const n = v.naam;
    if (f === 'lobby') { u = rij().length ? 'Kies iemand uit de wachtkamer, of laat het lot beslissen.' : 'Nog niemand in de wachtkamer.'; }
    if (f === 'intro') { t = 'De gordijnen gaan open'; b('Sla over', h('verder'), 'wijn'); }
    if (f === 'eigen') { t = 'Eigen koffer kiezen'; u = `${n} kiest welke koffer dicht blijft.${v.wijst ? ` Kijkt nu naar koffer ${v.wijst}.` : ''}`; }
    if (f === 'gekozen') { t = `Koffer ${v.eigen}`; u = 'Die blijft dicht tot het einde.'; b('Verder', h('verder'), 'wijn'); }
    if (f === 'spel') { t = `Ronde ${v.ronde + 1} van 9`; u = `Nog ${v.nog} ${v.nog === 1 ? 'koffer' : 'koffers'} tot oma belt.${v.wijst ? ` ${n} kijkt naar koffer ${v.wijst}.` : ''}`; }
    if (f === 'hand') { t = `Koffer ${v.hand.k}`; if (v.hand.open) { u = `Er zat ${euro(v.hand.bedrag)} in.`; b('Verder', h('verder'), 'goud'); } else { u = 'Jij weet ook niet wat erin zit.'; b('Maak hem open', h('verder'), 'goud'); b('Leg terug, verkeerde koffer', h('terug'), 'wijn'); } }
    if (f === 'bank') { t = 'Oma telt haar geld'; u = v.tot ? 'Oma belt zo vanzelf. Pas je iets aan, dan wacht ze op jou.' : 'Klaar? Laat oma bellen.'; b('Laat oma bellen', h('verder'), 'goud'); }
    if (f === 'bel') { t = 'De telefoon gaat'; u = `${n} moet nu opnemen.`; b('Neem op voor de speler', h('verder'), 'wijn'); }
    if (f === 'bod') { t = euro(v.bod.bedrag); u = `Ja of nee, oma? ${n} kiest zelf. Klinkt het antwoord hardop, dan kun jij ook drukken.`; b(zeker === 'deal' ? 'Zeker weten?' : DEAL.ja, vraag('deal', () => spel.doe({ t: 'deal' })), 'groen'); b(zeker === 'geen' ? 'Zeker weten?' : DEAL.nee, vraag('geen', () => spel.doe({ t: 'geen' })), 'rood'); }
    if (f === 'nee') { t = DEAL.sorry; u = v.ronde === 8 ? 'Nu zijn er nog twee koffers over.' : 'Op naar de volgende ronde.'; b('Verder', h('verder'), 'goud'); }
    if (f === 'deal') { t = DEAL.ja + '!'; u = `${n} neemt ${euro(v.win)} mee. Wat zat er in koffer ${v.eigen}?`; b(`Maak koffer ${v.eigen} open`, h('verder'), 'goud'); }
    if (f === 'wissel') { t = 'De laatste twee'; u = `${n} mag koffer ${v.eigen} houden of wisselen voor koffer ${v.ander}.`; b(`Houd koffer ${v.eigen}`, () => spel.doe({ t: 'wissel', ja: false }), 'wijn'); b(`Wissel naar koffer ${v.ander}`, () => spel.doe({ t: 'wissel', ja: true }), 'wijn'); }
    if (f === 'slot') { t = `Koffer ${v.eigen}`; u = 'Hij gaat zo open…'; b('Nu openmaken', h('verder'), 'goud'); }
    if (f === 'einde') { t = `${n} wint ${euro(v.win)}`; u = v.deal ? `In de koffer zat ${euro(v.inEigen)}.` : 'Gespeeld tot de laatste koffer.'; b(`Nog een keer met ${n}`, () => begin(null), 'goud'); b('Volgende speler', klaar, 'wijn'); }
    if (v.pauze) { L.length = 0; t = 'Pauze'; u = 'Het spel staat stil.'; b('Verder spelen', h('pauze', { aan: false }), 'goud'); }
    else if (!['lobby', 'einde'].includes(f)) b(zeker === 'stop' ? 'Zeker weten?' : 'Stop dit spel', vraag('stop', klaar), 'wijn');
    const k = JSON.stringify([t, u, L.map(x => [x[0], x[2]]), v.seq]); if (k !== kK) { kK = k; $('regT').textContent = t; $('regU').textContent = u; $('knoppen').replaceChildren(...L.map(a => knop(...a))); }
    $('pauzeK').hidden = ['lobby', 'einde'].includes(f) || v.pauze;
    const bank = f === 'bank' || f === 'bel'; $('bankv').hidden = !bank; if (bank) { const d = Rg.ownerDocument.activeElement; if (d !== $('voorstel')) $('voorstel').value = euro(v.voorstel.bedrag); if (d !== $('zin')) $('zin').value = v.voorstel.tekst; $('voorstel').disabled = f !== 'bank'; alle('[data-x]').forEach(x => { x.disabled = f !== 'bank'; }); $('fGem').textContent = euro(Math.round(v.gem)); $('fMax').textContent = euro(v.rest.at(-1)); }
    if (kk) { kk.hidden = !['eigen', 'spel'].includes(f) || v.pauze; if (!kk.hidden) for (let n = 1; n <= 26; n++) { kb[n].disabled = n === v.eigen || v.open.includes(n); kb[n].setAttribute('aria-pressed', v.wijst === n); } }
    $('rijv').hidden = f !== 'lobby'; const r = rij(); const rk = JSON.stringify(r.map(x => [x.naam, x.uid])); if (rK !== rk) { rK = rk; if ($('loot')) $('loot').disabled = !r.length; $('wachtrij').replaceChildren(...r.map(x => { const l = maak('li', '', x.naam); l.append(knop('Speelt', () => begin(x), 'klein')); return l; })); }
    for (const x of alle('[data-vorm]')) x.setAttribute('aria-pressed', x.dataset.vorm === stand.vorm); for (const x of alle('[data-host]')) x.setAttribute('aria-pressed', x.dataset.host === stand.host);
    $('zelf').checked = v.inst.zelf; $('autob').checked = v.inst.autobank; $('introb').checked = v.inst.intro; $('gul').value = v.inst.gul; $('gulT').textContent = v.inst.gul ? (v.inst.gul > 0 ? '+' : '') + v.inst.gul + '%' : 'gewoon';
  }
  const inst = (id, k) => { $(id).onchange = e => { spel.host({ t: 'inst', inst: { [k]: e.target.checked } }); e.target.blur(); }; }; inst('zelf', 'zelf'); inst('autob', 'autobank'); inst('introb', 'intro'); $('gul').oninput = e => spel.host({ t: 'inst', inst: { gul: +e.target.value } });
  $('voorstel').onfocus = e => { spel.host({ t: 'bod', bedrag: spel.S.bod?.bedrag }); e.target.select(); }; $('voorstel').onchange = e => { const x = naarGetal(e.target.value); if (x) spel.host({ t: 'bod', bedrag: x }); e.target.blur(); toon(); }; $('voorstel').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
  $('zin').onfocus = () => spel.host({ t: 'tekst', tekst: $('zin').value }); $('zin').oninput = e => spel.host({ t: 'tekst', tekst: e.target.value }); $('zin').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
  for (const x of alle('[data-x]')) x.onclick = () => { x.blur(); const S = spel.S.bod; if (S) spel.host({ t: 'bod', bedrag: +x.dataset.x ? Math.round(S.bedrag * x.dataset.x * 100) / 100 : S.advies }); };
  $('loot').onclick = () => { const r = rij(); if (r.length) begin(r[Math.floor(Math.random() * r.length)]); };
  // koffers aantikken voor de speler, als die het hardop zegt of als zijn telefoon hapert. Tweede tik = pakken.
  const kk = $('kiesk'), kb = []; if (kk) for (let n = 1; n <= 26; n++) { const b = maak('button', '', n); b.type = 'button'; b.onclick = () => { b.blur(); KLANK.wek(); spel.doe(spel.S.wijst === n ? { t: 'pak', k: n } : { t: 'wijs', k: n }); }; kb[n] = b; $('kiesr').append(b); } $('pauzeK').onclick = h('pauze', { aan: true });
  const zet = n => { Object.assign(stand, n); toneel.zetStand(stand); toon(); }; for (const x of alle('[data-vorm]')) x.onclick = () => zet({ vorm: x.dataset.vorm }); for (const x of alle('[data-host]')) x.onclick = () => zet({ host: x.dataset.host });
  for (const x of alle('[data-fx]')) x.onclick = () => { x.blur(); toneel.effect(x.dataset.fx); };
  $('muz').append(new Option('Past bij het moment', 'auto'), new Option('Geen muziek', ''), ...Object.entries(KLANK.GELUID).filter(([, g]) => g.lus).map(([k, g]) => new Option(g.wat, k))); $('muz').onchange = e => { KLANK.wek(); KLANK.kiesMuziek(e.target.value === 'auto' ? null : e.target.value); e.target.blur(); };
  const vo = KLANK.volumes(); $('vol').value = vo.vol; $('mvol').value = vo.mvol; $('vol').oninput = e => KLANK.zetVolume(+e.target.value); $('mvol').oninput = e => KLANK.zetMuziek(+e.target.value);
  $('geluiden').append(...[['bel', 'Telefoon'], ['opbouw', 'Spanning'], ['goed', 'Juichen'], ['slecht', 'Treurig'], ['hamer', 'Klap']].map(([k, n]) => knop(n, () => KLANK.snd(k), 'wijn')), knop('Stop', KLANK.alleStil, 'wijn'));
  const toets = e => { const a = Rg.ownerDocument.activeElement; if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(a?.tagName)) return; if (e.code === 'Space') { e.preventDefault(); a?.blur?.(); $('knoppen').querySelector('.goud')?.click(); } const vm = { Digit1: 'scene', Digit2: 'groot', Digit3: 'uit' }[e.code]; if (vm) zet({ vorm: vm }); if (e.code === 'KeyP') spel.host({ t: 'pauze', aan: !spel.S.pauze }); }; Rg.ownerDocument.addEventListener('keydown', toets);
  return { toon, zet, toets, stand: () => ({ ...stand }) };
}
