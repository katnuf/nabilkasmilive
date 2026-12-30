// Het scherm van de speler, op zijn telefoon: oma's huis in 3D, met de knoppen eroverheen. Eén versie voor twee manieren van spelen:
// met een host (dan staan jullie camera's links en rechts bovenaan en wacht de telefoon op de host) of gewoon met de familie op één telefoon, zonder host.
import { maak, borden, cheque, titel } from './delen.js?v=43';
import { euro, RONDES, BEDRAGEN } from './regels.js?v=43';
import { DEAL } from './config.js?v=43';
const lees = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, bewaar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } }, tril = p => { try { navigator.vibrate?.(p); } catch { } };
const UITLEG = 'Kies een koffer die dicht blijft. Maak daarna de andere koffers open. Na elke ronde belt oma met een bod. Zeg je ja, dan krijg je haar geld. Zeg je nee, dan speel je door.';

export function maakTelefoon(plek, { cam = null, doe, familie = null, wacht = () => 'Je zit in de stoel! De host begint zo.', klank = null, host = 'Host' }) {
  const e = maak('div', 'tel'), kop = maak('header'), vak = maak('div', 'vak'), brief = maak('div', 'brief'), onder = maak('div', 'onder'), paneel = maak('div', 'paneel'), voet = maak('footer'), menu = maak('div', 'menu'), B = borden(true), C = cheque(), T = titel();
  let v = null, k = '', zeker = null, zT, th = null, was = {}, wie = null, belT = 0, fam = lees('koffer.familie', { namen: [] }); if (!Array.isArray(fam.namen)) fam = { namen: [] }; wie = fam.namen[0]?.n || null; let opStream = !!familie?.metHost;
  const knop = (t, klas, f) => { const b = maak('button', 'knop ' + klas, t); b.type = 'button'; b.onclick = f; return b; };
  // bovenaan: jouw koffer, waar we zijn, en het menu
  const mijn = maak('div', 'mijnk'), waar = maak('div', 'waar'), waarT = maak('b'), stip = maak('span', 'stipjes'), mk = maak('button', 'menuk'); mk.type = 'button'; mk.setAttribute('aria-label', 'Menu'); mk.append(maak('i'), maak('i'), maak('i')); waar.append(waarT, stip); waar.setAttribute('role', 'status'); kop.append(mijn, waar, mk);
  const cams = {}; if (cam) for (const [id, naam] of [['host', host], ['speler', 'Jij']]) { const d = cams[id] = maak('div', 'tcam ' + id); d.append(...[cam(id)].flat(), maak('b', '', naam)); kop.append(d); }
  // de knoppen liggen onzichtbaar precies over de koffers in 3D
  const kveld = maak('div', 'kveld'), kn = []; for (let n = 1; n <= 26; n++) { const b = maak('button', 'kf'); b.type = 'button'; b.append(maak('i', '', n)); b.setAttribute('aria-label', 'Koffer ' + n); b.onclick = ev => { ev.stopPropagation(); doe(v.wijst === n ? { t: 'pak', k: n } : { t: 'wijs', k: n }); tril(12); }; kn[n] = b; kveld.append(b); }
  const kreet = maak('div', 'tkreet'), paar = maak('div', 'paar'), plat = maak('div', 'platk'), ring = maak('div', 'ring'); vak.append(ring, T, kveld, paar, plat, kreet); brief.append(C.e); onder.append(B.links); e.append(kop, vak, brief, paneel, onder, voet, menu); plek.append(e);
  vak.onclick = ev => { const r = e.getBoundingClientRect(); if (th?.aai(ev.clientX - r.left, ev.clientY - r.top)) { klank?.snd('kat', { g: .6 }); tril(25); } };
  const roep = (t, klein = '', klas = '') => { kreet.className = 'tkreet'; kreet.replaceChildren(maak('b', '', t), ...(klein ? [maak('span', '', klein)] : [])); if (t) { void kreet.offsetWidth; kreet.className = 'tkreet aan ' + klas; } };
  // belangrijke keuzes vragen twee tikken, zodat niemand per ongeluk ja of nee zegt
  const dubbel = (id, t, t2, klas, f) => knop(zeker === id ? t2 : t, klas + (zeker === id ? ' zeker' : ''), () => { if (zeker === id) { zeker = null; return f(); } zeker = id; clearTimeout(zT); zT = setTimeout(() => { zeker = null; k = ''; teken(); }, 4000); k = ''; teken(); });

  /* ---------- de familie: wie doen er mee, en wie won het meest ---------- */
  const slaOp = () => bewaar('koffer.familie', fam), volgende = () => { const i = fam.namen.findIndex(x => x.n === v?.naam); return fam.namen.length > 1 ? fam.namen[(i + 1) % fam.namen.length].n : null; };
  const erbij = n => { n = n.trim().replace(/\s+/g, ' ').slice(0, 14); if (!n) return false; if (!fam.namen.some(x => x.n.toLowerCase() === n.toLowerCase())) { fam.namen.push({ n, best: null }); slaOp(); } wie = fam.namen.find(x => x.n.toLowerCase() === n.toLowerCase()).n; return true; };
  const start = n => { wie = n; if (!fam.namen.some(x => x.n === n)) erbij(n); familie.begin(n); };
  function lobby() {
    if (!familie) return [maak('p', 'groot', wacht())];
    const keus = []; if (familie.metHost) { const q = maak('div', 'manier'); q.setAttribute('role', 'group'); q.setAttribute('aria-label', 'Hoe wil je spelen?'); for (const [t, ja] of [['Op de stream', true], ['Met de familie', false]]) { const b = maak('button', '', t); b.type = 'button'; b.setAttribute('aria-pressed', opStream === ja); b.onclick = () => { opStream = ja; k = ''; teken(); }; q.append(b); } keus.push(q); if (opStream) return [q, maak('p', 'uitleg', UITLEG)]; }
    const l = maak('div', 'meedoen'); l.setAttribute('role', 'group'); l.setAttribute('aria-label', 'Wie is er aan de beurt?'); for (const x of fam.namen) { const d = maak('div', 'naam' + (x.n === wie ? ' aan' : '')), b = maak('button', '', x.n), w = maak('button', 'wegk', '×'); b.type = w.type = 'button'; b.setAttribute('aria-pressed', x.n === wie); b.onclick = () => { wie = x.n; k = ''; teken(); }; w.setAttribute('aria-label', x.n + ' weghalen'); w.onclick = () => { fam.namen = fam.namen.filter(y => y !== x); if (wie === x.n) wie = fam.namen[0]?.n || null; slaOp(); k = ''; teken(); }; d.append(b, w); l.append(d); }
    const f = maak('form', 'erbij'), i = maak('input'), ok = maak('button', 'knop klein', 'Erbij'); i.type = 'text'; i.maxLength = 14; i.placeholder = fam.namen.length ? 'Nog iemand?' : 'Vul een naam in'; i.autocomplete = 'off'; i.enterKeyHint = 'done'; i.setAttribute('aria-label', 'Naam'); f.append(i, ok); f.onsubmit = ev => { ev.preventDefault(); if (erbij(i.value)) { k = ''; teken(); e.querySelector('.erbij input')?.focus({ preventScroll: true }); } else i.focus(); };
    return [...keus, maak('h2', '', fam.namen.length ? 'Wie is er aan de beurt?' : 'Wie doen er mee?'), ...(fam.namen.length ? [l] : []), f, maak('p', 'uitleg', UITLEG)];
  }
  function uitslag() {
    const w = maak('strong', 'winst'), goed = v.win >= v.inEigen, L = [maak('h2', '', v.naam + ' wint'), w, maak('p', 'groot', v.deal ? `In koffer ${v.eigen} zat ${euro(v.inEigen)}. ${goed ? 'Goed naar oma geluisterd!' : 'Dat had meer kunnen zijn.'}` : `Met koffer ${v.eigen}, zonder naar oma te luisteren.`)]; w.textContent = euro(v.win); w.style.setProperty('--n', Math.max(7, euro(v.win).length)); w.classList.toggle('goed', v.win >= 1000);
    if (familie && v.solo) { const l = maak('ol', 'stand'), r = fam.namen.filter(x => x.best !== null).sort((a, b) => b.best - a.best); for (const x of r.slice(0, 5)) { const q = maak('li', x.n === v.naam ? 'aan' : ''); q.append(maak('span', '', x.n), maak('b', '', euro(x.best))); l.append(q); } if (r.length > 1) L.push(maak('h3', '', 'Beste winst van de familie'), l); } return L;
  }
  /* het bedrag vliegt uit de koffer naar zijn plek op het bord */
  function vlieg(b) { const doel = B.vak(b)?.getBoundingClientRect(), a = e.getBoundingClientRect(), r = vak.getBoundingClientRect(); if (!doel || matchMedia('(prefers-reduced-motion:reduce)').matches) return; const q = maak('b', 'vliegt ' + (b >= 50000 ? 'hoog' : ''), euro(b)); e.append(q); const x0 = r.left + r.width / 2 - a.left, y0 = r.top + r.height * .42 - a.top, x1 = doel.left + doel.width / 2 - a.left, y1 = doel.top + doel.height / 2 - a.top; q.animate([{ transform: `translate(${x0}px,${y0}px) translate(-50%,-50%) scale(1)`, opacity: 0 }, { transform: `translate(${x0}px,${y0 + 10}px) translate(-50%,-50%) scale(1)`, opacity: 1, offset: .25 }, { transform: `translate(${(x0 + x1) / 2 + 20}px,${(y0 + y1) / 2 - 30}px) translate(-50%,-50%) scale(.8)`, opacity: 1, offset: .6 }, { transform: `translate(${x1}px,${y1}px) translate(-50%,-50%) scale(.42)`, opacity: 1 }], { duration: 850, easing: 'cubic-bezier(.5,0,.6,1)' }).onfinish = () => q.remove(); }

  function teken() {
    if (!v) return; const f = v.fase, solo = f === 'lobby' ? !!familie && !opStream : v.solo, open = v.hand?.open, nk = JSON.stringify([f, v.seq, zeker, v.solo, opStream]);
    for (let n = 1; n <= 26; n++) { const b = kn[n], uit = v.open?.includes(n) || n === v.eigen; b.disabled = uit || !['eigen', 'spel'].includes(f); b.classList.toggle('weg', !!v.open?.includes(n)); b.classList.toggle('mijn', n === v.eigen); b.classList.toggle('kies', v.wijst === n); b.setAttribute('aria-pressed', v.wijst === n); b.setAttribute('aria-label', v.wijst === n ? `Koffer ${n}, tik nog eens om hem te pakken` : 'Koffer ' + n); }
    if (nk === k) return; k = nk; e.dataset.fase = f; e.classList.toggle('open', !!open); e.classList.toggle('metcams', !!cam && !solo);
    waarT.textContent = { lobby: '', intro: '', eigen: 'Kies jouw koffer', gekozen: `Koffer ${v.eigen} is van jou`, spel: `Ronde ${v.ronde + 1}`, hand: `Koffer ${v.hand?.k}`, bank: 'Oma telt haar geld', bel: 'Oma belt!', bod: `Bod ${v.ronde + 1} van 9`, nee: DEAL.sorry + '!', deal: DEAL.ja + '!', wissel: 'De laatste twee', slot: `Jouw koffer: ${v.eigen}`, einde: '' }[f] || ''; waar.classList.toggle('leeg', !waarT.textContent);
    stip.replaceChildren(...(f === 'spel' || f === 'hand' ? Array.from({ length: RONDES[v.ronde] }, (_, i) => maak('i', i < RONDES[v.ronde] - v.nog ? 'op' : '')) : [])); if (f === 'spel') stip.setAttribute('aria-label', `nog ${v.nog} ${v.nog === 1 ? 'koffer' : 'koffers'}`);
    mijn.replaceChildren(...(v.eigen && !['lobby', 'gekozen'].includes(f) ? [maak('small', '', 'Van jou'), maak('b', '', v.eigen)] : [])); mijn.classList.toggle('uit', !mijn.children.length);
    const V = [], hint = t => V.push(maak('p', 'hint', t)), door = (t, klas = 'goud') => V.push(knop(t, klas, () => doe({ t: 'verder' })));
    paneel.replaceChildren(...(f === 'lobby' ? lobby() : f === 'einde' ? uitslag() : []));
    { const l = paneel.querySelector('.meedoen'), q = l?.querySelector('.aan'); if (q) l.scrollLeft = q.offsetLeft - l.offsetLeft - (l.clientWidth - q.offsetWidth) / 2; }
    if (f === 'lobby') { if (familie && opStream) V.push(knop('Start het spel', 'goud', () => familie.metHost())); else if (familie) V.push(wie ? knop(`${wie} begint`, 'goud', () => start(wie)) : knop('Begin', 'goud', () => { const i = e.querySelector('.erbij input'); if (erbij(i.value)) start(wie); else i.focus(); })); else hint('Even wachten op de host.'); }
    if (f === 'intro') solo ? door('Sla over', 'licht') : hint('Oma doet de gordijnen open.');
    if (f === 'eigen') v.wijst ? V.push(knop(`Koffer ${v.wijst} is van mij`, 'goud', () => doe({ t: 'pak', k: v.wijst }))) : hint('Deze blijft dicht tot het einde.');
    if (f === 'gekozen') hint('Hij blijft dicht tot het einde.');
    if (f === 'spel') v.wijst ? V.push(knop(`Open koffer ${v.wijst}`, 'goud', () => doe({ t: 'pak', k: v.wijst }))) : hint(`Tik op een koffer. ${v.nog === 1 ? 'Nog 1' : 'Nog ' + v.nog} tot oma belt.`);
    if (f === 'hand') open ? hint(v.hand.goed ? (v.hand.groot ? 'Heerlijk! Die wilde je kwijt.' : 'Mooi, die kan weg.') : v.hand.groot ? 'Au! Dat was een grote.' : 'Jammer, die had je liever nog.') : solo ? door('Nu openen!') : hint('Spannend…');
    if (f === 'bank') hint('Ze kijkt wat er nog in de koffers zit.');
    if (f === 'bel') V.push(knop('Opnemen', 'groen opneem', () => doe({ t: 'neem' })));
    if (f === 'bod') V.push(dubbel('deal', DEAL.ja, 'Zeker? Tik nog eens', 'groen', () => doe({ t: 'deal' })), dubbel('geen', DEAL.nee, 'Zeker? Tik nog eens', 'rood', () => doe({ t: 'geen' })));
    if (f === 'nee') hint(v.ronde === 8 ? 'Nu zijn er nog twee koffers over.' : 'Dapper! We gaan door.');
    if (f === 'deal') solo ? door(`Kijk wat er in koffer ${v.eigen} zat`) : hint('Straks zie je wat er in jouw koffer zat.');
    if (f === 'wissel') V.push(dubbel('houd', `Houd ${v.eigen}`, 'Zeker? Tik nog eens', 'goud', () => doe({ t: 'wissel', ja: false })), dubbel('ruil', `Wissel naar ${v.ander}`, 'Zeker? Tik nog eens', 'licht', () => doe({ t: 'wissel', ja: true })));
    if (f === 'slot') solo ? door('Nu openen!') : hint('Spannend…');
    if (f === 'einde') { if (solo) { const n = volgende(); V.push(n ? knop('Nu ' + n, 'goud', () => start(n)) : knop('Nog een keer', 'goud', () => start(v.naam)), knop('Namen', 'licht', () => doe({ t: 'lobby' }))); } else if (familie?.metHost) V.push(knop('Nog een keer', 'goud', () => familie.metHost()), knop('Terug', 'licht', () => familie.klaar())); else hint('Goed gespeeld! De host gaat zo verder.'); }
    paar.replaceChildren(...(f === 'wissel' ? [maak('b', '', 'Jouw koffer'), maak('b', '', 'De laatste')] : [])); plat.textContent = f === 'hand' && open ? euro(v.hand.bedrag) : f === 'hand' || f === 'slot' ? 'Spannend…' : f === 'einde' ? euro(v.inEigen) : f === 'bank' ? 'Oma telt haar geld…' : f === 'bel' ? 'Tring, tring!' : '';
    voet.replaceChildren(...V); if (['bod', 'nee', 'deal'].includes(f)) C.toon(v); if (v.pauze) toonMenu(true);
  }
  /* wat er één keer gebeurt als het spel een stap verder gaat */
  function overgang() {
    const f = v.fase, nieuw = f !== was.fase, op = v.hand?.open && !was.open; if (nieuw) { roep(''); paneel.scrollTop = 0; }
    if (nieuw && f === 'spel' && was.fase !== 'hand') roep('Ronde ' + (v.ronde + 1), v.nog === 1 ? '1 koffer' : v.nog + ' koffers'); if (nieuw && f === 'nee') setTimeout(() => v.fase === 'nee' && roep(DEAL.sorry + '!', '', 'rood'), 700);
    if (op) { const b = v.hand.bedrag; tril(v.hand.groot ? [60, 60, 160] : 40); setTimeout(() => vlieg(b), 750); } if (nieuw && f === 'deal') tril([40, 60, 40, 60, 200]);
    if (nieuw && f === 'einde') { tril([60, 80, 200]); if (familie && v.solo && was.fase === 'slot') { const x = fam.namen.find(y => y.n === v.naam); if (x && (x.best === null || v.win > x.best)) { x.best = v.win; slaOp(); k = ''; teken(); } } }
    was = { fase: f, open: v.hand?.open };
  }
  setInterval(() => { if (v?.fase !== 'bel' || v.pauze) return belT = 0; const s = Math.floor((Date.now() - v.van) / 3000) + 1; if (s !== belT) { belT = s; tril([350, 120, 350, 120, 350]); } }, 100);

  /* ---------- menu ---------- */
  let stopZeker = false; function toonMenu(aan) {
    menu.classList.toggle('aan', aan); menu.toggleAttribute('inert', !aan); if (!aan) return; const s = klank?.staatAan() || { muziek: true, geluid: true }, b = maak('div', 'blad'), sch = (wat, t) => { const q = knop('', 'schuif', () => { klank?.wek(); klank?.zetAan(wat, !s[wat]); toonMenu(true); }); q.append(maak('span', '', t), maak('i', s[wat] ? 'aan' : '', s[wat] ? 'Aan' : 'Uit')); q.setAttribute('aria-pressed', s[wat]); return q; }, bezig = v && !['lobby', 'einde'].includes(v.fase);
    b.append(maak('h2', '', v?.pauze ? 'Pauze' : 'Menu'), sch('muziek', 'Muziek'), sch('geluid', 'Geluiden'), ...(cam && !v?.solo && !familie ? [maak('p', 'uitleg', 'Zet geluid alleen aan als je oortjes in hebt. Anders hoort de stream alles dubbel.')] : []), maak('p', 'uitleg', UITLEG)); if (bezig && v.solo) b.append(knop(stopZeker ? 'Zeker? Tik nog eens' : 'Stop dit spel', 'rood', () => { if (!stopZeker) { stopZeker = true; return toonMenu(true); } stopZeker = false; toonMenu(false); doe({ t: 'lobby' }); })); b.append(knop(bezig ? 'Verder spelen' : 'Sluit', 'goud', dicht)); menu.replaceChildren(b);
  }
  const dicht = () => { stopZeker = false; toonMenu(false); if (v?.pauze && v.solo) doe({ t: 'pauze', aan: false }); }; mk.onclick = () => { klank?.wek(); if (v?.solo && !['lobby', 'einde'].includes(v.fase)) doe({ t: 'pauze', aan: true }); toonMenu(true); }; menu.onclick = ev => { if (ev.target === menu) dicht(); }; toonMenu(false);

  /* ---------- maten: het 3D-beeld past zich aan het vrije vak aan, en de knoppen aan de koffers ---------- */
  function maten() {
    if (!th || e.clientWidth < 10) return; const a = e.getBoundingClientRect(), r = vak.getBoundingClientRect(), w = Math.round(a.width), h = Math.round(a.height); th.vak = { x: r.left - a.left, y: r.top - a.top, b: Math.max(40, r.width), h: Math.max(40, r.height) }; if (w !== th.p.w || h !== th.p.h) th.maat(w, h);
    if (['eigen', 'spel', 'intro', 'gekozen', 'hand'].includes(v?.fase)) th.plekken().forEach((p, n) => { const s = kn[n].style; s.left = p[0] - th.vak.x + 'px'; s.top = p[1] - th.vak.y + 'px'; s.width = p[2] + 'px'; s.height = p[3] + 'px'; });
  }
  const ro = new ResizeObserver(maten); ro.observe(vak); ro.observe(e);
  return {
    e, toon(n) { if (v && n.fase !== v.fase) zeker = null; const dichtgaan = v?.pauze && !n.pauze; v = n; B.toon(v, v.fase === 'hand' && v.hand.open && !was.open ? 1550 : 0); if (dichtgaan) toonMenu(false); teken(); overgang(); th?.toon(v); maten(); }, teken() { k = ''; teken(); },
    async laad() { await document.fonts.load('40px Kop'); const { default: Theater } = await import('./podium.js?v=43'), c = maak('canvas'); e.prepend(c); try { th = new Theater(c, { staand: true }); } catch (x) { c.remove(); e.classList.add('zonder3d'); throw x; } c.setAttribute('aria-hidden', 'true'); maten(); if (v) th.toon(v); th.start(); requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add('met3d'))); return th; },
    get th() { return th; }
  };
}
