// Het scherm van een speler: het toneel rechtop, met onderin een paneel waar alleen staat wat hij nu nodig heeft.
// doe(a) stuurt een zet weg. geheim() zegt wat er in zijn eigen koffer zit (true of false), of null als hij het niet mag weten.
import { maakToneel } from './toneel.js?v=1';
import { TIJD } from './regels.js?v=1';
import { maak, zie, zegOp } from './gedeeld.js?v=1';
import * as KLANK from './klank.js?v=1';
export function maakTelefoon(doos, { cam, doe, voet = () => [], host = false, samen = false, geluidKnop = null } = {}) {
  const E = maak('div', 'tel'), bal = maak('div', 'balk'), P = maak('div', 'paneel'); let ik = null, geheim = null, v = null, sleutel = '', open = false; doos.append(E);
  const toneel = maakToneel(E, { vorm: 'sta', cam, ik: () => ik, host }); toneel.e.append(bal, P); if (samen) toneel.e.classList.add('samen');
  if (geluidKnop) { const b = maak('button', 'geluidk'); b.type = 'button'; const t = () => { const a = geluidKnop.aan(); b.setAttribute('aria-label', a ? 'Geluid uitzetten' : 'Geluid aanzetten'); b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.5z" fill="currentColor"/>${a ? '<path d="M15.500 9a4.500 4.500 0 010 6M18 6.500a8 8 0 010 11"/>' : '<path d="M16 9.500l5 5M21 9.500l-5 5"/>'}</svg>`; }; b.onclick = () => { geluidKnop.wissel(); t(); }; t(); bal.append(b); }
  const status = maak('span', 'status'); bal.append(status);
  const knop = (t, f, k = '') => { const b = maak('button', 'kn ' + k); b.type = 'button'; b.append(...[t].flat()); b.onclick = () => { KLANK.wek(); KLANK.snd('knop'); f(b); }; return b; }, naam = i => v.spelers[i]?.naam || '';
  /* wat zit er in je koffer? Zitten jullie in één kamer, dan zie je het alleen zolang je drukt: anders kijkt iemand mee over je schouder. */
  const briefje = () => { const o = naam(v.kiezer), d = maak('div', 'brief ' + (geheim ? 'goud' : 'niks')); d.append(maak('b', '', geheim ? 'Jij hebt het geld' : 'Jouw koffer is leeg'), maak('span', '', geheim ? `Laat ${o} de eigen koffer houden.` : `Laat ${o} met je ruilen.`)); return d; };
  function vast(kind, dicht) { const w = maak('div', 'vast'), k = maak('button', 'kn donker'); k.type = 'button'; k.append('Houd vast om te kijken'); const zien = ja => { w.classList.toggle('open', ja); }; k.onpointerdown = e => { e.preventDefault(); k.setPointerCapture?.(e.pointerId); zien(true); dicht?.(); }; k.onpointerup = k.onpointercancel = () => zien(false); k.oncontextmenu = e => e.preventDefault(); k.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') zien(true); }; k.onkeyup = k.onblur = () => zien(false); w.append(kind, k); return w; }
  let klokT = [];
  function paneel() {
    const f = v.fase, bluf = ik === v.kijker, kiest = ik === v.kiezer, over = v.spelers[ik]?.uit !== null && v.spelers[ik]; klokT.forEach(clearInterval); klokT = [];
    const nieuw = [f, v.r, v.d, ik, geheim, v.zegt, v.pauze, f === 'lobby' || f === 'winnaar' ? JSON.stringify(v.zaal || 0) + (v.voetnr || 0) : '', f === 'praat' && kiest ? wachtNog() > 0 : ''].join('|'); if (nieuw === sleutel) { if (f === 'praat' && kiest) aftel(); return; } sleutel = nieuw; P.replaceChildren(); P.className = 'paneel ' + f; P.style.pointerEvents = v.pauze ? 'none' : '';
    zegOp(status, ['praat', 'haast', 'kijk', 'gekozen', 'open'].includes(f) ? v.finale ? 'De finale' : `${v.ronde} ${v.rondes[v.r].length > 1 ? `${v.d + 1} van ${v.rondes[v.r].length}` : ''}` : '');
    if (f === 'lobby' || f === 'winnaar') { P.append(...voet(v)); return; }
    if (f === 'kijk' && bluf) {
      const c = maak('canvas', 'mijnk'); c.width = 460; c.height = 354; const t = maak('div', 'onthul'); t.append(c, briefje()); const klaar = knop('Klaar, ik ga bluffen', () => doe({ t: 'gezien' }), 'rood'); if (samen) { let eerst = true; P.append(maak('p', 'tip', 'Zorg dat niemand meekijkt.'), vast(t, () => { if (eerst) { eerst = false; toneel.eigenKoffer(c, geheim); setTimeout(() => KLANK.snd('open'), 500); } }), klaar); } else { P.append(maak('p', 'tip', 'Alleen jij ziet dit.'), t, klaar); toneel.eigenKoffer(c, geheim); setTimeout(() => KLANK.snd('open'), 500); } return;
    }
    if ((f === 'praat' || f === 'haast') && bluf) {
      const z = maak('div', 'zeg'); z.append(maak('span', '', 'Wat zeg je?')); for (const [w, t] of [['geld', 'Er zit geld in'], ['leeg', 'Hij is leeg']]) { const b = knop(t, () => doe({ t: 'zeg', w }), 'licht'); b.setAttribute('aria-pressed', v.zegt === w); z.append(b); } P.append(samen ? vast(briefje()) : briefje(), z); return;
    }
    if ((f === 'praat' || f === 'haast') && kiest) {
      const zei = v.zegt ? `${naam(v.kijker)} zegt: “${v.zegt === 'geld' ? 'er zit geld in' : 'hij is leeg'}”` : `${naam(v.kijker)} weet waar het geld zit. Jij niet.`; P.append(maak('p', 'vraag' + (f === 'haast' ? ' nu' : ''), f === 'haast' ? 'Kies nu!' : zei)); const r = maak('div', 'keuzes'); for (const [ruil, a, b] of [[false, 'Houden', 'mijn eigen koffer'], [true, 'Ruilen', `met ${naam(v.kijker)}`]]) { const k = knop([maak('b', '', a), maak('small', '', b)], () => { doe({ t: 'kies', ruil }); r.classList.add('klaar'); k.classList.add('gekozen'); }, ruil ? 'rood' : 'blauw'); k.disabled = f === 'praat' && wachtNog() > 0; r.append(k); } P.append(r); if (f === 'praat') { const t = maak('p', 'tip aftel'); P.append(t); aftel(); } return;
    }
    if (['praat', 'haast', 'kijk'].includes(f)) { if (f === 'kijk') { if (kiest) P.append(maak('p', 'kleinet', 'Jij kiest straks: je eigen koffer houden, of ruilen.')); return; } const t = maak('div', 'mee'); t.append(maak('b', '', f === 'haast' ? `${naam(v.kiezer)} moet kiezen!` : v.zegt ? `${naam(v.kijker)} zegt: “${v.zegt === 'geld' ? 'er zit geld in' : 'hij is leeg'}”` : `${naam(v.kijker)} bluft, ${naam(v.kiezer)} kiest`), maak('span', '', samen ? 'Kijk mee en zeg niks!' : 'Kijk mee. Je microfoon staat nu uit.')); P.append(t); }
  }
  let skew = null; const wachtNog = () => Math.ceil(TIJD.vroeg - ((v.pauze ? v.nu : Date.now() - (skew ?? 0)) - v.van) / 1000), aftel = () => { const t = P.querySelector('.aftel'); if (!t) return; const n = wachtNog(); zegOp(t, n > 0 ? `Eerst luisteren. Kiezen kan over ${n}…` : 'Je mag nu kiezen, of eerst nog praten.'); };
  setInterval(() => { if (v?.fase === 'praat' && ik === v.kiezer) paneel(); }, 250);
  return { e: E, toneel, laad: () => toneel.laad(), munten: toneel.munten, toon(n, i, g) { const d = Date.now() - n.nu; if (skew === null || d < skew || d > skew + 1500 || n.pauze) skew = d; v = n; ik = i; geheim = g; toneel.toon(n); paneel(); }, opnieuw() { sleutel = ''; if (v) paneel(); } };
}
