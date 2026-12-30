// HET SCHERM VAN EEN SPELER, op zijn telefoon: het hele spel rechtop, met alle animaties, en onderin alleen wat hij nu nodig heeft.
// Aan de beurt = het toetsenbord. Laatje kiezen = tik in de kast. Anders = één zin die zegt wat er gebeurt.
// opties: doe(zet) stuurt een zet naar de regels. cam(id) geeft het beeld van een speler. voet(v) geeft de knoppen in de wachtkamer en na afloop. Is er een host (v.host), dan staat zijn camera bovenin tussen de scores.
import { maak, maakToneel } from './toneel.js?v=43';
import { PUNT, FINALE, DUUR } from './regels.js?v=43';
import { snd } from './klank.js?v=43';
const LUID = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path fill="currentColor" d="M4 9.5v5h3.2L12 19V5L7.2 9.5z"/><g data-aan><path d="M15.5 9a4.2 4.2 0 0 1 0 6"/><path d="M18.3 6.2a8.2 8.2 0 0 1 0 11.6"/></g><path data-uit d="m16 9.5 5 5m0-5-5 5"/></svg>';
const WISSEN = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5h11v14H9l-6-7z"/><path d="m12.2 9.4 4.6 5.2m0-5.2-4.6 5.2"/></svg>';

export function maakTelefoon(plek, { doe, cam, voet = () => null, klikCam = null, geluidKnop = null }) {
  const e = maak('div', 'tel'), box = maak('div', 'box'), pan = maak('div', 'paneel weg'), draai = maak('div', 'draai', 'Draai je telefoon rechtop om mee te spelen.'), P = (k, ...x) => { const d = maak('p', 'wat ' + k); d.append(...x.filter(Boolean)); return d; };
  e.append(box, pan, draai); plek.append(e); let v = null, ik = 0, sleutel = '', buf = '', bufStap = -1, laatst = 0, soort = '', beurtNu = false;
  const T = maakToneel(box, { cam, klikCam, staand: true, kies: i => tik(i), bij: () => { sleutel = ''; paneel(); } });
  if (geluidKnop) { const b = maak('button', 'geluidk'); b.type = 'button'; b.innerHTML = LUID; const zet = a => { b.setAttribute('aria-pressed', a); b.setAttribute('aria-label', a ? 'Geluid uitzetten' : 'Geluid aanzetten'); }; zet(geluidKnop.aan()); b.onclick = () => zet(geluidKnop.wissel()); box.querySelector('.hud').append(b); }

  /* ---------- toetsenbord ---------- */
  const kb = maak('div', 'toetsen'), toets = {}; for (const r of ['qwertyuiop', 'asdfghjkl', '⏎zxcvbnm⌫']) { const d = maak('div'); for (const c of r) { const b = maak('button', c === '⏎' ? 'knip' : c === '⌫' ? 'wis' : '', c === '⏎' ? 'Knip!' : c); b.type = 'button'; if (c === '⌫') { b.innerHTML = WISSEN; b.setAttribute('aria-label', 'Wis een letter'); } b.onclick = () => { toetsIn(c); b.blur(); }; toets[c] = b; d.append(b); } kb.append(d); }
  const typt = () => v?.fase === 'raad' && v.wie === ik && !v.pauze;
  /* wat jij typt staat meteen in beeld en gaat als heel woord naar de host: zo raakt er nooit een letter kwijt, ook niet op een trage verbinding */
  function toetsIn(c) {
    if (!typt()) return; if (c === '⏎') { snd('klik'); return doe({ t: 'knip' }); } const oud = buf; buf = c === '⌫' ? buf.slice(0, -1) : (buf + c).slice(0, v.n); if (buf === oud) return; snd('klik'); laatst = performance.now(); doe({ t: 'typ', w: buf }); beeld();
  }
  function letters() { const w = { niet: 1, bijna: 2, goed: 3 }, st = {}; v.rijen.forEach((r, y) => r.u && !(v.fase === 'kijk' && y === v.rijen.length - 1) && [...r.w].forEach((c, i) => { if (w[r.u[i]] > (w[st[c]] || 0)) st[c] = r.u[i]; })); for (const c in toets) if (/^[a-z]$/.test(c)) toets[c].className = st[c] || ''; kb.classList.toggle('uit', !typt()); }

  /* ---------- laatje kiezen: één keer tikken wijst aan, nog een keer (of de knop) maakt open ---------- */
  function tik(i) { if (v?.fase !== 'laden' || v.wie !== ik) return; doe(v.wijst === i ? { t: 'pak', i } : { t: 'wijs', i }); }
  const openK = maak('button', 'groot'); openK.type = 'button'; openK.onclick = () => { if (v?.wijst != null) { snd('klik'); doe({ t: 'pak', i: v.wijst }); } };

  /* ---------- wat staat er onderin? ---------- */
  const zegt = (a, b, k = '') => { const d = maak('div', 'zegt'); if (!v.host) { const g = maak('div', 'gezicht'), m = maak('img'); m.src = new URL('beeld/h_praat.webp', import.meta.url).href; m.alt = ''; g.append(m); d.append(g); } else d.classList.add('kaal_'); d.append(P('breed ' + k, maak('b', '', a), b && maak('span', '', b))); return d; };
  /* welk soort paneel hoort bij dit moment? geen, balk (één zin), laden, toetsen of vrij (eigen knoppen) */
  function soortNu() {
    const f = v.fase; if (v.pauze) return 'balk'; if (f === 'lobby' || f === 'einde') return 'vrij'; if (['intro', 'afval', 'lade'].includes(f) || f === 'klaar' && T.st.opening) return 'geen';
    return f === 'laden' ? (v.wie === ik ? 'laden' : 'balk') : ik >> 1 === v.ploeg ? 'toetsen' : 'balk';
  }
  function inhoud() {
    const f = v.fase, mijn = ik >> 1, ons = mijn === v.ploeg, ikNu = v.wie === ik, wie = v.spelers[v.wie], ZIJ = v.team[1 - mijn], TEAM = v.team[v.ploeg], fin = v.soort === 'finale';
    if (v.pauze) return ['balk', [zegt('Even pauze', 'Het spel gaat zo verder.')]];
    if (f === 'lobby' || f === 'einde') { const x = voet(v); return x ? ['vrij', x] : ['geen']; }
    if (['intro', 'afval', 'lade'].includes(f) || f === 'klaar' && T.st.opening) return ['geen'];
    if (f === 'laden') {
      const nog = v.tot && v.tot - v.t < 10.5 ? Math.max(0, Math.ceil(v.tot - v.t)) : 0; if (!ikNu) return ['balk', [zegt(ons ? `${wie} kiest een laatje` : `${TEAM} kiezen een laatje`, ons ? 'Roep maar welk nummer jij wilt!' : 'Hopen op de tondeuze…')]];
      const n = v.wijst; openK.textContent = n == null ? 'Tik op een laatje' : `Open laatje ${n + 1}`; openK.disabled = n == null; return ['laden', [P('ik', maak('b', '', v.trek > 1 ? `Kies nog ${v.trek} laatjes` : 'Jij mag een laatje kiezen'), nog ? maak('span', '', `nog ${nog}`) : null), openK]];
    }
    if (ons) {
      const r = v.reden, a = f === 'goed' ? ['Goed!', fin ? '' : `${PUNT} punten erbij`] : f === 'mis' ? ['Helaas', `Het was ${v.woord.toUpperCase()}`] : f === 'kijk' ? ['Even kijken…', ''] : ikNu ? (f === 'klaar' ? ['Jij mag typen', 'Zet je klaar!'] : ['Jij typt!', v.rijen.length ? '' : 'Overleg met je maatje.']) : f === 'klaar' ? [`${wie} mag typen`, 'Denk mee!'] : [`${wie} typt`, 'Denk hardop mee!'];
      return ['toetsen', [P(ikNu && ['klaar', 'raad'].includes(f) ? 'ik' : '', maak('b', '', a[0]), a[1] && maak('span', '', a[1])), kb]];
    }
    return ['balk', [f === 'goed' ? zegt(`${TEAM} hebben het goed`, fin ? '' : 'Ze mogen een laatje openen.') : f === 'mis' ? zegt('Niet geraden', `Het woord was ${v.woord.toUpperCase()}.`) : fin ? zegt(`${TEAM} spelen de finale`, `${FINALE.woorden.length} woorden in ${FINALE.tijd / 60} minuten.`) : zegt(`${TEAM} raden`, f === 'klaar' && v.over ? `Zij nemen het woord over.` : 'Niet voorzeggen! Kunnen zij het niet, dan mogen jullie.')]];
  }
  function paneel() {
    if (!v) return; const k = JSON.stringify([ik, v.stap, v.fase, v.wijst, v.pauze, T.st.opening, v.spelers, v.team, v.stoel, v.kamer, v.inst?.woorden, v.fase === 'laden' ? Math.min(11, Math.ceil(v.tot - v.t)) : 0]);
    if (k !== sleutel) {
      sleutel = k; const [, x] = inhoud(), s = x ? soortNu() : 'geen'; e.style.setProperty('--k', `var(--${ik < 2 ? 'blauw' : 'rood'})`); pan.classList.toggle('weg', s === 'geen'); if (x) { if (x.length !== pan.children.length || x.some((q, i) => q !== pan.children[i])) pan.replaceChildren(...x); } soort = s; maat();
      const b = typt() || v.fase === 'laden' && v.wie === ik; if (b && !beurtNu) { try { navigator.vibrate?.(60); } catch { } } beurtNu = b;
    }
    if (soort === 'toetsen') letters();
  }
  function maat() { const hoog = soort === 'geen' ? 0 : pan.offsetHeight; if (T.st.vrij !== hoog || T.st.toets !== (soort === 'toetsen') || T.st.ik !== ik) T.zet({ vrij: hoog, toets: soort === 'toetsen', ik }); }
  new ResizeObserver(() => { if (v) maat(); }).observe(pan);

  function beeld() {
    if (!v || !e.offsetWidth) return; if (v.stap !== bufStap) { bufStap = v.stap; buf = v.invoer; } else if (v.invoer !== buf && performance.now() - laatst > 900) buf = v.invoer;      // de host kan ook voor je typen
    e.dataset.fase = v.fase; const n = typt() ? { ...v, invoer: buf } : v; T.st.ik = ik; { const s = soortNu(); T.st.toets = s === 'toetsen'; if (s === 'geen') T.st.vrij = 0; } T.toon(n); paneel();
  }
  return { e, box, toneel: T, toon(n) { v = n; beeld(); }, zet(i) { if (i !== ik) { ik = i; sleutel = ''; beeld(); } }, get wie() { return ik; }, toets: toetsIn, laad: T.laad, opnieuw() { sleutel = ''; beeld(); }, DUUR };
}

/* Tussen twee berichten door loopt de klok op de telefoon zelf door. geef(v) bij elk bericht, nu() geeft het beeld van dit moment. */
export function klokker() {
  let v = null, t0 = 0; return { geef(n) { v = n; t0 = performance.now(); }, nu() { if (!v) return null; if (v.pauze) return v; const d = Math.min(3, (performance.now() - t0) / 1000); return { ...v, t: v.t + d, rest: v.fase === 'raad' ? Math.max(0, v.rest - d) : v.rest }; } };
}
