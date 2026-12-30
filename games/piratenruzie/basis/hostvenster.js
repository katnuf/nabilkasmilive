// HET HOSTVENSTER: alle knoppen van de host in een eigen venster, zodat de stream er geen last van heeft. In elke ronde hetzelfde.
// Dit bestand start vanzelf, want ploeg.js laadt het. Een ronde hoeft alleen in zijn html te zeggen wat van de host is:
//
//   <section data-host="Bediening" data-host-hoofd data-host-als=".hud">...</section>
//       data-host="Titel"     komt in het hostvenster, en verdwijnt van het spelscherm zolang het hostvenster open is
//       data-host-hoofd       hoort bovenaan (de grote knoppen van dit moment)
//       data-host-eerst       staat nog boven de andere hoofdblokken
//       data-host-als=".hud"  alleen laten zien als <body> hierop past (een css-keuze)
//   data-host-alleen          staat nooit op het spelscherm, alleen in het hostvenster (samen met data-host)
//   data-host-weg             verdwijnt van het spelscherm zolang het hostvenster open is, zonder kopie in het hostvenster
//   data-host-niet            een stukje binnen data-host dat niet mee hoeft
//   data-host-knop            in dit element van het menu komt de knop "Hostvenster" (achteraan)
//
// Gewone html is genoeg: koppen, <p>, knoppen (.groot = hoofdknop, .goed, .fout), keuzelijsten, invoervakken, .st met min en plus, .t0 en .t1 voor een team.
// Een knop in het hostvenster klikt op de echte knop van het spel. Een <kbd> in een knop is meteen de sneltoets in het hostvenster.
// Is het venster open, dan heeft <html> de klasse hv-open en komt er een gebeurtenis 'piratenruzie:host' met detail.open.
//
// Op de site draait elke ronde in een iframe binnen ../index.html. Dat venster is dan het spelscherm: het neemt de knoppen van de ronde over in zijn eigen hostvenster
// (zie alsKind, onderaan). Een ronde hoeft daar niks voor te doen.
//
// Twee vensters in dezelfde browser praten via BroadcastChannel, een ander apparaat via de mogelijkheid 'room' van de pagina (alleen jezelf, dus dezelfde Claude-login).

const html = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const maak = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; if (x !== undefined) e.textContent = x; return e; };
const losnaam = () => 'x' + Math.random().toString(36).slice(2, 8), IK = losnaam(), sinds = Date.now();
const mij = /^#host(-[a-z0-9]+)?$/.exec(location.hash);
export const hostvenster = { open: false, isHost: !!mij };

/* Rondes die zelf nog geen data-host in hun html hebben. zelf: hun eigen knop om het hostpaneel te verbergen. */
const P = 'https://claude.ai/artifact/', H = (host, als, meer) => ({ host, hostAls: als, ...meer }), HOOFD = { hostHoofd: '' }, WEG = { hostWeg: '' }, NIET = { hostNiet: '' }, START_ = { hostHoofd: '', hostKnop: '' };
const PAGINAS = [
  { t: /ronde 2/i, naam: 'Tong Verloren', link: P + '22Xc7byqor26YtW9qnMX8b', zelf: { knop: () => $(document.body.classList.contains('geenhost') ? '#hAan' : '#hWeg'), dicht: () => document.body.classList.contains('geenhost') }, delen: {
    '#hInhoud': H('Bediening', '.hud', HOOFD), '#begin_ nav': H('Tong Verloren', '.start', START_), '#begin_ form': H('Instellingen', '.start'), '#einde nav': H('Uitslag', '.klaar', HOOFD), '#schermen': H('Wat zie je op het spelscherm?', '.hud'), '#boven': H('Spel', ''), '#hAan': NIET } },
  { t: /ronde 3/i, naam: 'Ooglapjes', link: P + 'WEMUPvnKCD4vjJYkXTVW4M', delen: {
    '#menu .knoppen': H('Ooglapjes', '[data-fase=menu]', START_), '#inst': H('Instellingen', '[data-fase=menu]'), '#bord .knoppen': H('Volgende beurt', '[data-fase=bord]', HOOFD), '#wissel': H('Wie stuurt?', '[data-fase=bord]'), '#uitslag .knoppen': H('Uitslag', '[data-fase=uitslag]', HOOFD), '#balk': H('Spel', '') } },
  { t: /ronde 4/i, naam: 'Het verboden woord', link: P + '9JvpJ9xX9PWaavF6T4fmKj', zelf: { knop: () => $('#hostknop'), dicht: () => document.body.classList.contains('hostweg') }, delen: {
    '#host': H('Bediening', ':is([data-fase=klaar],[data-fase=tel],[data-fase=speel],[data-fase=reactie],[data-fase=op])', HOOFD), '#host h2': NIET, '#links>div': H('Het verboden woord', '[data-fase=menu]', START_), '#menu form': H('Instellingen', '[data-fase=menu]'), '#einde nav': H('Uitslag', '[data-fase=uit]', HOOFD), '#sla': H('Animatie', '[data-fase=film]', HOOFD), '#zicht': H('Wat zie je op het spelscherm?', ':not([data-fase=menu],[data-fase=film],[data-fase=uit])'), '#geluid': H('Spel', ':not([data-fase=menu],[data-fase=film])'), '#stop': H('Spel', ':not([data-fase=menu],[data-fase=film])'), '#hostknop': WEG, '#start': WEG, '#verder': WEG, '#verderpauze': WEG } },
  { t: /ronde 5/i, naam: 'Aura farm', link: P + 'KSGtESwtq7zkwUP1t5h2qT', zelf: { knop: () => $('#hostknop'), dicht: () => !document.body.classList.contains('host') }, delen: {
    '#host': H('Bediening', '.spelend', HOOFD), '#host header': NIET, '#kop>div': H('Aura farm', '.start', START_), '#begin form': H('Instellingen', '.start'), '#verder': H('Volgende stap', ':has(#melding.aan)', HOOFD), '#hervat': WEG, '#einde nav': H('Uitslag', '.klaar', HOOFD), '#boven': H('Spel', ''), '#hostknop': NIET } },
  { t: /./, naam: 'Piratenruzie', link: P + 'Hq7ogYnTGuS8PQPFguVqJZ', delen: {} },
];
const PAG = PAGINAS.find(p => p.t.test(document.title)), START = '.start,[data-fase=menu]';
const eigenSite = !/claude/.test(location.hostname) && self === top;      // op de site is het hostvenster gewoon dezelfde pagina
const SCHIL = (() => { try { return self !== top && parent.PIRATENSCHIL || null; } catch { return null; } })();      // draait deze ronde binnen het hele spel?
let kindVan = () => null, kind_ = null, gen = 0;      // de ronde die nu in het iframe draait

/* ---------- berichten heen en weer ---------- */
let kanaal = null, kamer = null, nr = 0; const gehoord = {}, viaKanaal = {}, delen_ = {}, rol = { doe() {} };
try { kanaal = new BroadcastChannel('piratenruzie-host'); kanaal.onmessage = e => { if (e.data?.id) { viaKanaal[e.data.id] = Date.now(); binnen(e.data); } }; } catch { }
function binnen(m) { if (!m || typeof m !== 'object' || typeof m.id !== 'string' || m.id === IK) return; const g = gehoord[m.id] ||= new Set(); if (g.has(m.n)) return; g.add(m.n); if (g.size > 400) g.delete(g.values().next().value); rol.doe(m); }
/* aan: voor wie het is. Hoort die ons al via het kanaal, dan hoeft het niet ook nog via de kamer. */
function stuur(m, aan) {
  m = { ...m, id: IK, n: ++nr }; try { kanaal?.postMessage(m); } catch { } if (!kamer || (aan && Date.now() - (viaKanaal[aan] || 0) < 8e4)) return;
  const s = JSON.stringify(m), G = 1100; if (s.length <= G) return kamer.emit('host', { m: s }).catch(() => {}); const d = Math.ceil(s.length / G); for (let i = 0; i < d; i++) kamer.emit('host', { k: `${IK}-${nr}`, i, d, m: s.slice(i * G, i * G + G) }).catch(() => {});
}
const kamerVan = {};      // welk apparaat in de kamer bij welk venster hoort, zodat we merken dat iemand het sluit
function uitKamer({ isMe, sameTab, data, peer }) { // alleen je eigen vensters mogen het spel bedienen
  if (!isMe || sameTab || typeof data?.m !== 'string') return; let s = data.m; if (data.k) { const q = delen_[data.k] ||= []; q[data.i] = s; if (q.filter(x => x !== undefined).length < data.d) return; s = q.join(''); delete delen_[data.k]; } try { const m = JSON.parse(s); if (typeof m.id === 'string') kamerVan[m.id] = peer; binnen(m); } catch { }
}
const metKamer = globalThis.claude?.use ? Promise.resolve(globalThis.claude.use('room')).then(r => { if (r) { kamer = r; r.on('host', uitKamer); r.onPeers?.(({ left }) => left.forEach(p => { for (const id in kamerVan) if (kamerVan[id] === p.peer) { delete kamerVan[id]; rol.doe({ s: 'dag', id }); } })); } }).catch(() => {}) : Promise.resolve();

/* ---------- lezen: van de html van het spel naar een lijst met tekst, knoppen en vakken ---------- */
const sleutels = new WeakMap(), bijSleutel = new Map(); let teller = 0;
const sl = e => { let k = sleutels.get(e); if (!k) { k = 'e' + ++teller; sleutels.set(e, k); bijSleutel.set(k, new WeakRef(e)); } return k; };
const zie = e => !e.hidden && !e.hasAttribute('data-host-niet') && !/^(SCRIPT|STYLE|SVG|CANVAS|VIDEO|IMG|TEMPLATE)$/i.test(e.tagName) && getComputedStyle(e).display !== 'none';
const net = s => s.replace(/\s+/g, ' ').trim();
function tekst(e, zonder = 'KBD') { let s = ''; for (const n of e.childNodes) if (n.nodeType === 3) s += n.data; else if (n.nodeType === 1 && n.tagName !== zonder && n.tagName !== 'KBD' && zie(n)) s += (/^inline$/.test(getComputedStyle(n).display) ? '' : ' ') + tekst(n, zonder) + (n.tagName === 'WBR' || /^inline$/.test(getComputedStyle(n).display) ? '' : ' '); return s; }
const KLAS = ['goed', 'fout', 'dubbel'];
function leesKnop(e) { const kl = [...e.classList], kb = $('kbd', e), sub = [...e.children].find(c => c.tagName === 'SMALL' && zie(c)), n = { t: 'k', k: sl(e), x: net(tekst(e, 'SMALL')) }; if (sub) n.s = net(tekst(sub)); if (kb && net(kb.textContent)) n.kb = net(kb.textContent); if (e.disabled) n.u = 1; if (e.hasAttribute('aria-pressed')) n.p = e.getAttribute('aria-pressed') === 'true' ? 1 : 0; if (e.getAttribute('aria-label')) n.a = e.getAttribute('aria-label'); if (kl.includes('groot')) n.h = kl.includes('licht') ? 1 : 2; const c = KLAS.find(q => kl.includes(q)); if (c) n.c = c; return n; }
function leesVak(e, x) { const n = { t: 'v', k: sl(e), x: x || net(e.getAttribute('aria-label') || e.placeholder || '') }; if (e.tagName === 'SELECT') { n.v = 'kies'; n.o = [...e.options].filter(o => !o.hidden).map(o => [o.value, o.text]); n.w = e.value; } else if (/checkbox|radio/.test(e.type)) { n.v = 'vink'; n.w = e.checked; } else { n.v = 'tekst'; n.w = e.value; if (e.maxLength > 0) n.m = e.maxLength; } if (e.disabled) n.u = 1; return n; }
const VAK = 'select,input:not([type=hidden]),textarea';
function lees(e) {
  if (!zie(e)) return []; const T = e.tagName; return binnenin(e, T);
}
function binnenin(e, T = e.tagName) {
  if (T === 'BUTTON' || T === 'A') return [leesKnop(e)]; if (e.matches(VAK)) return [leesVak(e)];
  if (T === 'DETAILS') { const s = $('summary', e); return [{ t: 'd', x: net(tekst(s)), n: [...e.children].filter(c => c !== s).flatMap(lees) }]; }
  const kids = [...e.children].filter(zie), stap = kids.find(c => c.tagName === 'OUTPUT') ? e : kids.find(c => [...c.children].some(q => q.tagName === 'OUTPUT') && c.querySelectorAll('button').length === 2 && !$(VAK, e));
  if (stap && e.querySelectorAll('button').length === 2) { const [a, b] = $$('button', stap).map(leesKnop), over = [...e.childNodes].filter(c => c !== stap && !['BUTTON', 'OUTPUT'].includes(c.tagName)).map(c => c.nodeType === 3 ? c.data : c.nodeType === 1 ? tekst(c) : '').join(' '); return [{ t: 'st', x: net(over), a, b, w: net($('output', stap).textContent) }]; }
  if (T === 'LABEL') { const v = $(VAK, e); if (v) { const x = [...e.childNodes].filter(c => c !== v).map(c => c.nodeType === 3 ? c.data : c.nodeType === 1 && zie(c) ? tekst(c) : '').join(' '); return [leesVak(v, net(x))]; } }
  if (/^H[1-4]$/.test(T)) { const s = $('small', e); return [{ t: 'h', x: net(tekst(e, 'SMALL')), ...(s && zie(s) ? { s: net(tekst(s)) } : {}) }]; }
  if (!$('button,a,' + VAK + ',h1,h2,h3,h4,p,ol,ul,details,output', e)) { // alleen tekst: kleine, dikke en gewone stukjes
    const d = []; for (const c of e.childNodes) { const x = net(c.nodeType === 3 ? c.data : c.nodeType === 1 && zie(c) ? tekst(c) : ''); if (x) d.push([c.tagName === 'SMALL' ? 's' : /^(B|STRONG)$/.test(c.tagName || T) ? 'b' : '', x]); } return d.length ? [{ t: 'p', d }] : [];
  }
  let n = [...e.childNodes].flatMap(c => c.nodeType === 3 ? (net(c.data) ? [{ t: 'p', d: [['', net(c.data)]] }] : []) : c.nodeType === 1 ? lees(c) : []); if (!n.length) return []; n = rijen(n);
  const team = e.classList.contains('t0') ? 0 : e.classList.contains('t1') ? 1 : null; if (team !== null && !e.matches('form,nav')) return [{ t: 'g', c: team, n }];
  if (T === 'LI') return n.length > 1 ? [{ t: 'g', n }] : n; return n;
}
/* knoppen die naast elkaar staan blijven een rij */
function rijen(n) { const uit = []; for (const q of n) { const v = uit.at(-1); if (q.t === 'k' && v?.t === 'r') uit[uit.length - 1] = { t: 'r', n: [...v.n, q] }; else if (q.t === 'k' && v?.t === 'k') uit[uit.length - 1] = { t: 'r', n: [v, q] }; else uit.push(q); } return uit; }

/* ============================== het spelscherm ============================== */
let bronnen = [], hosts = {}, vuil = 0, dichtOp = 0, staat = 0, laatsteStuur = 0, gestuurd = [], zelfDicht = false, actief = Date.now();
const eigen = !!$('[data-host]');      // zegt de ronde het zelf in zijn html, dan is de lijst hierboven niet nodig
function merk() { if (!eigen) for (const [s, d] of Object.entries(PAG.delen)) $$(s).forEach(e => Object.assign(e.dataset, Object.fromEntries(Object.entries(d).filter(([, v]) => v !== undefined)))); bronnen = $$('[data-host]').sort((a, b) => (b.dataset.hostHoofd !== undefined) - (a.dataset.hostHoofd !== undefined)); }
const kind = () => { let k = null; try { k = kindVan() || null; } catch { } if (k !== kind_) { kind_ = k; gen++; if (k && hostvenster.open) k.open(true); } return k; };
/* de knoppen van de ronde en van het spel eromheen: eerst alles voor dit moment, daarna de rest */
const stand = () => { const k = kind(), d = k ? JSON.parse(JSON.stringify(k.stand()), (q, v) => q === 'k' && typeof v === 'string' ? `g${gen}:${v}` : v).map(x => ({ ...x, i: x.i + 1000 * gen })) : []; return [...d, ...eigenStand()].sort((a, b) => b.h - a.h); };
const eigenStand = () => samen(bronnen.map((e, i) => { const als = e.dataset.hostAls; if (e.hidden || (als && !document.body.matches(als))) return null; const n = rijen(binnenin(e)), titel = n[0]?.t === 'h' && e.matches('form') ? n.shift().x : e.dataset.host; return n.length ? { i, titel, h: e.dataset.hostHoofd === undefined ? 0 : e.dataset.hostEerst === undefined ? 1 : 2, n } : null; }).filter(Boolean));
/* twee stukjes met dezelfde titel worden één kaart */
function samen(l) { const uit = []; for (const d of l) { const v = uit.find(q => q.titel === d.titel && q.h === d.h); if (v) v.n = rijen([...v.n.flatMap(q => q.t === 'r' ? q.n : [q]), ...d.n]); else uit.push(d); } return uit; }
function deel(alles) { // alleen wat er veranderd is
  if (!hostvenster.open) return; if (alles) merk(); const nu = stand(), js = nu.map(d => JSON.stringify(d)), plek = nu.map(d => d.i); const oud = new Map(gestuurd.map(g => [g.i, g.s])); const uit = nu.filter((d, k) => alles || oud.get(d.i) !== js[k]); if (!alles && !uit.length && plek.join() === gestuurd.map(g => g.i).join()) return;
  gestuurd = nu.map((d, k) => ({ i: d.i, s: js[k] })); laatsteStuur = Date.now(); const h = Object.keys(hosts); stuur({ s: 'staat', nr: ++staat, alles: alles ? 1 : 0, plek, delen: uit }, h.length === 1 ? h[0] : null);
}
const straks = () => { if (!vuil && hostvenster.open) vuil = setTimeout(() => { vuil = 0; deel(); }, 90); };
const meld = aan => stuur({ s: 'er', naam: naamNu(), act: actief, dicht: document.hidden ? 1 : 0, stom: navigator.userActivation && !navigator.userActivation.hasBeenActive ? 1 : 0 }, aan);
const naamNu = () => document.body.dataset.hostNaam || PAG.naam;
function gaOpen() { clearTimeout(dichtOp); dichtOp = 0; pil(); if (hostvenster.open) return; merk(); hostvenster.open = true; html.classList.add('hv-open'); uitleg.hidden = true; if (PAG.zelf && !PAG.zelf.dicht()) { PAG.zelf.knop()?.click(); zelfDicht = true; } kind()?.open(true); dispatchEvent(new CustomEvent('piratenruzie:host', { detail: { open: true } })); dispatchEvent(new Event('resize')); }
function gaDicht() { clearTimeout(dichtOp); dichtOp = 0; hosts = {}; uitleg.hidden = true; if (hostvenster.open) { hostvenster.open = false; html.classList.remove('hv-open'); if (zelfDicht && PAG.zelf.dicht()) PAG.zelf.knop()?.click(); zelfDicht = false; kind()?.open(false); dispatchEvent(new CustomEvent('piratenruzie:host', { detail: { open: false } })); dispatchEvent(new Event('resize')); } pil(); }
/* in het menu komen de knoppen meteen terug; tijdens het spel blijft de stream rustig en staat er alleen een klein knopje */
function kwijt() { if (Object.keys(hosts).length) return; if (document.body.matches(START)) gaDicht(); else pil(); }
function spelHoort(m) {
  if (m.s === 'hoi') { if (m.bij !== IK) { if (hosts[m.id]) { delete hosts[m.id]; kwijt(); } return meld(m.id); } const nieuw = !hosts[m.id]; hosts[m.id] = Date.now(); gaOpen(); meld(m.id); if (nieuw || (m.nr !== staat && Date.now() - laatsteStuur > 1300)) deel(true); return; }
  if (m.s === 'dag' && hosts[m.id]) { delete hosts[m.id]; if (!Object.keys(hosts).length) dichtOp = setTimeout(() => { dichtOp = 0; kwijt(); }, 2500); return; }
  if (m.bij !== IK || !hosts[m.id]) return; const q = /^g(\d+):(.+)$/.exec(m.k); if (q) { if (kind() && +q[1] === gen) kind_.doe({ ...m, k: q[2] }); straks(); } else voerUit(m);
}
function voerUit(m) {
  const e = bijSleutel.get(m.k)?.deref(); if (!e || !e.isConnected || e.disabled) return;
  if (m.s === 'klik') { if (e.matches('button,a')) e.click(); } else if (m.s === 'zet' && e.matches(VAK)) { if (/checkbox|radio/.test(e.type)) { if (e.checked !== !!m.w) e.click(); } else { e.value = String(m.w).slice(0, e.maxLength > 0 ? e.maxLength : 400); for (const t of ['input', 'change']) e.dispatchEvent(new Event(t, { bubbles: true })); } } straks();
}
const pilknop = maak('button', '', 'Hostvenster'), uitleg = maak('section', 'hv-uitleg');
function pil() { if (SCHIL) return; const los = hostvenster.open && !Object.keys(hosts).length && !dichtOp; const weg = hostvenster.open ? !los : !document.body.matches(START), x = los ? 'Hostvenster is dicht' : 'Hostvenster', plek = !los && $('[data-host-knop]') || html, k = plek === html ? 'hv-pil' : 'groot licht hv-inmenu'; if (pilknop.hidden !== weg) pilknop.hidden = weg; if (pilknop.textContent !== x) pilknop.textContent = x; if (pilknop.className !== k) pilknop.className = k; if (pilknop.parentNode !== plek) plek.append(pilknop); if (weg && !uitleg.hidden) uitleg.hidden = true; }
function bouwPil() {
  const link = eigenSite ? location.href.split('#')[0] : PAG.link, naar = maak('a', 'hv-knop', 'Openen in een nieuw venster'), hier = maak('button', 'hv-knop licht', 'Dit scherm wordt het hostvenster'), terug = maak('button', 'hv-knop licht', 'Hier verder bedienen'), weg = maak('button', 'hv-kruis', '×'), kop = maak('h2', '', 'Hostvenster');
  naar.href = `${link}#host-${IK}`; naar.target = '_blank'; naar.rel = 'opener'; naar.onclick = e => { if (!eigenSite) return; const v = open(naar.href, 'piratenhost', 'popup,width=560,height=900'); if (v) e.preventDefault(); }; weg.setAttribute('aria-label', 'Sluiten'); weg.onclick = () => { uitleg.hidden = true; }; hier.onclick = wordHost; terug.onclick = gaDicht;
  uitleg.append(kop, weg, maak('p', '', 'Hier bedien je straks het hele spel. Op dit scherm blijven alleen het spel en de camera’s over.'), naar, maak('p', 'hv-klein', 'Zet de twee vensters naast elkaar of op twee schermen. Een spelscherm dat je niet ziet, staat stil.'), terug, hier, maak('p', 'hv-klein', 'Voor een tweede apparaat, zoals je telefoon: open daar deze pagina en kies deze knop.'));
  uitleg.hidden = true; pilknop.type = 'button'; pilknop.dataset.hostNiet = ''; pilknop.onclick = () => { uitleg.hidden = !uitleg.hidden; terug.hidden = !hostvenster.open; hier.hidden = hostvenster.open; uitleg.lastChild.hidden = hostvenster.open; }; html.append(uitleg); pil();
}
/* een ronde binnen het hele spel: geen eigen knopje en geen eigen verbinding, alleen vertellen welke knoppen er zijn */
function alsKind() {
  merk(); const zeg = () => SCHIL.straks(); new MutationObserver(zeg).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden', 'disabled', 'aria-pressed', 'data-fase', 'value'] });
  for (const t of ['input', 'change', 'click']) addEventListener(t, zeg, true); globalThis.PIRATENKIND = { stand: eigenStand, doe: voerUit, open: a => a ? gaOpen() : gaDicht() }; zeg();
}
/* voor het spel eromheen: zeg waar de ronde te vinden is, en open het hostvenster na een klik */
hostvenster.metKind = f => { kindVan = f; globalThis.PIRATENSCHIL = { straks }; };
hostvenster.toon = () => { const b = Math.min(1100, screen.availWidth), h = Math.min(940, screen.availHeight - 60); return open(`${location.href.split('#')[0]}#host-${IK}`, 'piratenhost', `popup,width=${b},height=${h}`); };
function alsSpel() {
  rol.doe = spelHoort; merk(); bouwPil(); const kijk = new MutationObserver(() => { straks(); pil(); }); kijk.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden', 'disabled', 'aria-pressed', 'data-fase', 'value'] });
  for (const t of ['input', 'change', 'click']) addEventListener(t, straks, true); addEventListener('pointerdown', e => { if (e.isTrusted) { actief = Date.now(); Object.keys(hosts).forEach(meld); } }, true); document.addEventListener('visibilitychange', () => { if (!document.hidden) actief = Date.now(); Object.keys(hosts).forEach(meld); });
  hartslag = setInterval(() => { const nu = Date.now(); let weg = 0; for (const h in hosts) if (nu - hosts[h] > 9e4) { delete hosts[h]; weg = 1; } if (weg) kwijt(); straks(); }, 1000); addEventListener('pagehide', () => stuur({ s: 'dag' })); meld();
}
let hartslag = 0;

/* ============================== het hostvenster ============================== */
const KB = { spatie: ' ', esc: 'escape', '⌫': 'backspace' };
function alsHost(wil) {
  hostvenster.isHost = true; html.classList.add('hv-host'); html.dataset.cams = 'nooit'; const spelen = {}; let nu = wil || null, stand_ = 0, dl = new Map(), plek = [], begin = Date.now();
  const top_ = maak('div', 'hv'), kop = maak('header'), titel = maak('h1', '', 'Hostvenster'), punt = maak('p', 'hv-stand'), kiezer = maak('select'), tips = maak('div', 'hv-tips'), veld = maak('main'), leeg = maak('section', 'hv-leeg'); kiezer.hidden = true; kiezer.setAttribute('aria-label', 'Welk spelscherm bedien je?');
  leeg.append(maak('h2', '', 'Nog geen spelscherm gevonden'), maak('p', '', 'Open Piratenruzie in een ander venster, of op een ander apparaat waar je met dezelfde account bent ingelogd. Dit venster vindt het vanzelf.')); kop.append(titel, punt, kiezer); top_.append(kop, tips, leeg, veld); html.append(top_);
  const zeg = (s, meer) => nu && stuur({ s, bij: nu, ...meer }, nu), hoi = () => stuur({ s: 'hoi', bij: nu, nr: stand_ }, nu);
  const klikOp = (k, e) => { zeg('klik', { k }); if (e) { e.classList.remove('hv-tik'); void e.offsetWidth; e.classList.add('hv-tik'); } };
  /* van lijst naar html, en daarna alleen bijwerken wat anders is, zodat je rustig kunt typen */
  const MAAK = {
    h: () => { const e = maak('h3'), b = maak('b'), s = maak('small'); e.append(b, s); return [e, n => { b.textContent = n.x; s.textContent = n.s || ''; }]; },
    p: () => { const e = maak('p'); let o = ''; return [e, n => { const j = JSON.stringify(n.d); if (j !== o) { o = j; e.replaceChildren(...n.d.map(([k, x]) => maak(k === 'b' ? 'b' : k === 's' ? 'small' : 'span', '', x))); } }]; },
    k: () => { const e = maak('button'), b = maak('span'), s = maak('small'), t = maak('kbd'); e.type = 'button'; e.append(b, s, t); e.onclick = () => { klikOp(e._n.k, e); e.blur(); }; return [e, n => { b.textContent = n.x; s.textContent = n.s || ''; t.textContent = n.kb || ''; e.disabled = !!n.u; e.className = 'hv-knop' + (n.h === 2 ? ' hoofd' : n.h === 1 ? ' mid' : ' licht') + (n.c ? ' ' + n.c : '') + (n.p ? ' aan' : ''); if (n.p === undefined) e.removeAttribute('aria-pressed'); else e.setAttribute('aria-pressed', !!n.p); if (n.a && n.x.length < 3) e.setAttribute('aria-label', n.a); }]; },
    v: n0 => { const e = maak('label', 'hv-vak'), x = maak('span'), i = maak(n0.v === 'kies' ? 'select' : 'input'); let o = '', wacht = 0; if (n0.v === 'vink') i.type = 'checkbox'; e.append(x, i); const w = () => n0.v === 'vink' ? i.checked : i.value, door = () => { clearTimeout(wacht); wacht = 0; zeg('zet', { k: e._n.k, w: w() }); }; i.addEventListener(n0.v === 'tekst' ? 'input' : 'change', () => { clearTimeout(wacht); wacht = setTimeout(door, n0.v === 'tekst' ? 250 : 0); }); i.addEventListener('blur', () => { if (wacht) door(); });
      return [e, n => { x.textContent = n.x; i.disabled = !!n.u; if (n.m) i.maxLength = n.m; if (n.o) { const j = JSON.stringify(n.o); if (j !== o) { o = j; i.replaceChildren(...n.o.map(([q, t]) => new Option(t, q))); } } if (wacht || (i === document.activeElement && n.v === 'tekst')) return; if (n.v === 'vink') i.checked = n.w; else if (i.value !== n.w) i.value = n.w; }]; },
    st: () => { const e = maak('div', 'hv-vak'), x = maak('span'), d = maak('div', 'hv-st'), [a, z] = MAAK.k(), w = maak('output'), [b, y] = MAAK.k(); d.append(a, w, b); e.append(x, d); return [e, n => { x.textContent = n.x; a._n = n.a; b._n = n.b; z(n.a); y(n.b); w.textContent = n.w; }]; },
    r: () => { const e = maak('div', 'hv-rij'); return [e, n => kinderen(e, n.n)]; }, g: () => { const e = maak('div'); return [e, n => { e.className = 'hv-groep' + (n.c === undefined ? '' : ' t' + n.c); kinderen(e, n.n); }]; },
    d: () => { const e = maak('details'), s = maak('summary'), d = maak('div'); e.append(s, d); return [e, n => { s.textContent = n.x; kinderen(d, n.n); }]; },
  };
  const zet = (e, n) => { e._n = n; e._zet(n); }, nieuw = n => { const [e, z] = (MAAK[n.t] || MAAK.p)(n); e._t = n.t + (n.v || ''); e._zet = z; zet(e, n); return e; };
  function kinderen(e, lijst) { lijst.forEach((n, i) => { const c = e.children[i]; if (c && c._t === n.t + (n.v || '')) zet(c, n); else { const v = nieuw(n); c ? c.replaceWith(v) : e.append(v); } }); while (e.children.length > lijst.length) e.lastElementChild.remove(); }
  const kaarten = new Map(); function teken() { let vorige = null; for (const i of plek) { const d = dl.get(i); if (!d) continue; let k = kaarten.get(i); if (!k) { k = maak('section'); k.append(maak('h2'), maak('div', 'hv-in')); kaarten.set(i, k); } k.className = d.h ? 'hoofd' : ''; k.children[0].textContent = d.titel; kinderen(k.children[1], d.n); if (vorige ? vorige.nextElementSibling !== k : veld.firstElementChild !== k) vorige ? vorige.after(k) : veld.prepend(k); vorige = k; } for (const [i, k] of kaarten) if (!plek.includes(i)) { k.remove(); kaarten.delete(i); } }
  function toon() {
    const T = Date.now(), lijst = Object.entries(spelen).filter(([, s]) => T - s.t < 9e4), s = spelen[nu], er = !!s && T - s.t < 9e4 && stand_ > 0; leeg.hidden = er || T - begin < 1500; veld.hidden = !er; punt.textContent = er ? `Verbonden met ${s.naam}` : 'Zoekt het spel…'; punt.classList.toggle('aan', er);
    const t = []; if (er && s.dicht) t.push('Het spelscherm is verstopt en staat daarom stil. Sleep dit tabblad los, zodat de twee vensters naast elkaar staan.'); if (er && s.stom && !s.dicht) t.push('Klik één keer op het spelscherm, anders hoor je geen geluid.'); if (tips.textContent !== t.join('')) tips.replaceChildren(...t.map(x => maak('p', '', x)));
    const vers = lijst.filter(([, q]) => T - q.t < 7e3); kiezer.hidden = vers.length < 2; const j = vers.map(([i]) => i).join(); if (kiezer.dataset.j !== j) { kiezer.dataset.j = j; kiezer.replaceChildren(...vers.map(([i, q], k) => new Option(`Spelscherm ${k + 1}: ${q.naam}`, i))); } if (nu) kiezer.value = nu;
  }
  const kies = i => { nu = i; stand_ = 0; dl = new Map(); plek = []; teken(); hoi(); toon(); }; kiezer.onchange = () => kies(kiezer.value);
  rol.doe = m => {
    if (m.s === 'er') { const eerst = !spelen[m.id]; spelen[m.id] = { naam: String(m.naam), act: m.act, dicht: m.dicht, stom: m.stom, t: Date.now() }; if (eerst && nu === m.id) hoi(); if (!spelen[nu] && (!wil || Date.now() - begin > 3000)) { const b = Object.entries(spelen).sort((a, z) => z[1].act - a[1].act)[0]; if (b) kies(b[0]); } toon(); }
    if (m.s === 'dag' && spelen[m.id]) { delete spelen[m.id]; if (nu === m.id) { nu = null; stand_ = 0; wil = null; } toon(); hoi(); }
    if (m.s === 'staat' && m.id === nu) { if (!m.alles && m.nr !== stand_ + 1) return hoi(); stand_ = m.nr; if (m.alles) dl = new Map(); plek = m.plek; m.delen.forEach(d => dl.set(d.i, d)); teken(); toon(); }
  };
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.target.closest?.('input,select,textarea,summary')) return; const b = $$('.hv button:not(:disabled)').find(q => q._n?.kb && (KB[q._n.kb.toLowerCase()] || q._n.kb.toLowerCase()) === e.key.toLowerCase()); if (b) { e.preventDefault(); klikOp(b._n.k, b); } });
  document.title = 'Hostvenster Piratenruzie'; hoi(); metKamer.then(hoi); setInterval(() => { if (nu && spelen[nu] && Date.now() - spelen[nu].t > 9e4) { delete spelen[nu]; nu = null; stand_ = 0; } if (!nu || !spelen[nu]) { const o = nu; nu = null; stuur({ s: 'hoi', bij: o, nr: 0 }); nu = o; } else hoi(); toon(); }, 2000); addEventListener('pagehide', () => stuur({ s: 'dag' })); addEventListener('pageshow', e => { if (e.persisted) hoi(); });
  setTimeout(toon, 1600); toon();
}
/* van dit scherm een hostvenster maken: het spel hieronder stopt */
function wordHost() { clearInterval(hartslag); stuur({ s: 'dag' }); window.requestAnimationFrame = () => 0; pilknop.remove(); uitleg.remove(); document.body.inert = true; $$('audio,video').forEach(v => v.pause()); alsHost(null); }

const css = maak('link'); css.rel = 'stylesheet'; css.href = new URL('hostvenster.css?v=42', import.meta.url).href; document.head.append(css);
if (mij) { alsHost(mij[1]?.slice(1) || null); await new Promise(() => {}); }      // het spel zelf start hier niet
else { const begin = SCHIL ? alsKind : alsSpel; if (document.body) begin(); else addEventListener('DOMContentLoaded', begin); }
