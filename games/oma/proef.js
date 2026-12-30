// De proefversie: telefoon, stream en regie op één pagina, zonder inloggen en zonder echte camera's.
// Op nabilkasmilive.nl nemen host.js, speler.js en familie.js deze plek in. De rest van de bestanden is gelijk.
import { maakDeal, maakBot, euro } from './regels.js?v=44';
import { maakToneel } from './toneel.js?v=44';
import { maakTelefoon } from './telefoon.js?v=44';
import { maakRegie } from './regie.js?v=44';
import { maakMomenten } from './momenten.js?v=44';
import * as KLANK from './klank.js?v=44';
import { maakRang } from './ranglijst.js?v=44';
import { DEAL } from './config.js?v=44';
const el = id => document.getElementById(id), kans = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 2 ** 32; };
let vuil = true, laatste = ['Yasmin']; const NAMEN = ['Yasmin', 'Appie', 'Samira', 'Moes', 'Karim', 'Loes'].map(naam => ({ naam })), POP = { Yasmin: 2, Appie: 1, Samira: 2, Moes: 1, Karim: 3, Loes: 2 };
const spel = maakDeal({ kans, wijzig: () => { vuil = true; } }), bot = maakBot(spel), momenten = maakMomenten();
const beelden = { speler: [], speler2: [], host: [] }, cam = id => { const i = new Image(); i.alt = ''; i.src = `plaatjes/${id === 'host' ? 'host' : id === 'speler' ? 'speler2' : 'speler1'}.webp`; beelden[id].push(i); return i; };
/* de ranglijst begint hier met voorbeeldnamen, zodat je ziet hoe hij eruitziet. Op de site begint hij leeg. */
const rang = maakRang({ lijst: [['Bilal', 1000000], ['Noor', 750000], ['Tante Fatiha', 412000], ['Sven', 305000], ['Ilias', 180000], ['Loubna', 96500], ['Daan', 51000], ['Oom Hassan', 25000], ['Esra', 9400], ['Jayden', 1000], ['Mimoun', 50]].map(([n, w], d) => ({ id: n, n, w, d })) });
/* solo = met de familie op één telefoon, zonder host */
const begin = (namen, solo = false) => { KLANK.wek(); laatste = namen; ['speler', 'speler2'].forEach((id, q) => beelden[id].forEach(i => { i.src = `plaatjes/speler${POP[namen[q]] || 1 + q * 2}.webp`; })); spel.host({ t: 'nieuw', namen, solo }); }, klaar = () => spel.host({ t: 'lobby' });
const toneel = maakToneel(el('box'), { cam }), tel = maakTelefoon(el('mobiel'), { cam, doe: a => { KLANK.wek(); spel.doe(a); }, familie: { begin: l => begin(l, true), metHost: twee => begin(twee ? (laatste.length === 2 ? laatste : ['Yasmin', 'Appie']) : laatste.slice(0, 1)), klaar }, klank: KLANK }), regie = maakRegie(el('regie'), { spel, toneel, rij: () => NAMEN, begin: l => begin(l ? l.map(x => x.naam) : laatste), klaar, rang, naRang: () => { vuil = true; } });

/* ---------- tabbladen: op een telefoon één ding tegelijk, op een groot scherm de telefoon altijd in beeld ---------- */
const TAB = { tel: ['tabT', 'mobiel'], regie: ['tabR', 'regie'] }, breed = matchMedia('(min-width:1500px)'); let nu = 'tel';
function tab(n) {
  if (breed.matches && n === 'tel') n = 'regie'; nu = n; for (const k in TAB) { const [t, p] = TAB[k], aan = k === n; el(t).setAttribute('aria-selected', aan); el(p).hidden = !aan; if (aan) el(t).classList.remove('stip'); }
  document.body.dataset.tab = n; laadStream();
}
for (const k in TAB) el(TAB[k][0]).onclick = () => tab(k);
/* een stip op het andere tabblad als daar iets te doen is */
function stip() { const S = spel.S, f = S.fase; el('tabT').classList.toggle('stip', el('mobiel').hidden && !breed.matches && !el('auto').checked && ['eigen', 'spel', 'bel', 'bod', 'wissel', 'geheim', 'praat'].includes(f)); el('tabR').classList.toggle('stip', el('regie').hidden && !S.solo && (f === 'deal' || f === 'bank' && !S.tot || f === 'hand' && !S.hand.open && S.inst.zelf)); document.body.classList.toggle('speelt', !['lobby', 'einde'].includes(f)); }
/* snel vooruit: de tussenliggende koffers gaan in één keer open */
function vooruit(tot) {
  if (['lobby', 'einde', 'deal', 'slot'].includes(spel.S.fase)) { const i = spel.S.inst.intro; spel.S.inst.intro = false; begin(laatste); spel.S.inst.intro = i; } let n = 0;
  if (spel.S.fase === 'bod' || spel.S.fase === 'bel' || spel.S.fase === 'bank') { while (spel.S.fase !== 'bod') spel.host({ t: 'verder' }); spel.doe({ t: 'geen' }); }
  while (!['wissel', 'kijk', 'geheim', 'praat'].includes(spel.S.fase) && !(tot === 'bod' && spel.S.fase === 'bank') && n++ < 300) { const S = spel.S, vrij = []; for (let k = 1; k <= 26; k++) if (!S.sp.some(p => p.eigen === k) && !S.open.includes(k)) vrij.push(k); if (S.fase === 'eigen' || S.fase === 'spel') spel.doe({ t: 'pak', k: vrij[Math.floor(kans() * vrij.length)] }); else if (S.fase === 'bod') spel.doe({ t: 'geen' }); else spel.host({ t: 'verder' }); }
}
el('snelBod').onclick = () => vooruit('bod'); el('snelEind').onclick = () => vooruit('eind');

/* een andere oma proberen: ze zit meteen achter het raam en belt */
const WIE = { riet: 'Oma Riet', chic: 'Oma Chic', cool: 'Oma Cool', krul: 'Oma Krul' }, wie = {};
try { const w = localStorage.getItem('koffer.oma'); if (WIE[w]) DEAL.oma = w; } catch { }
function kiesOma(id, bel = true) {
  DEAL.oma = id; try { localStorage.setItem('koffer.oma', id); } catch { } toneel.th?.zetOma(id); tel.th?.zetOma(id); for (const k in wie) wie[k].setAttribute('aria-pressed', k === id); tel.teken(); if (!bel) return; KLANK.wek();
  if (spel.S.pauze) spel.host({ t: 'pauze', aan: false }); if (['bel', 'bod', 'nee', 'deal'].includes(spel.S.fase)) return; if (['wissel', 'kijk', 'geheim', 'praat', 'steel'].includes(spel.S.fase)) klaar(); if (spel.S.fase !== 'bank') vooruit('bod'); spel.host({ t: 'verder' });
}
for (const id in WIE) { const b = wie[id] = document.createElement('button'), i = new Image(); b.type = 'button'; i.src = `plaatjes/oma_${id}.webp`; i.alt = ''; b.append(i, WIE[id]); b.onclick = () => { b.blur(); kiesOma(id); }; el('bankiers').append(b); }

/* speel je alleen op de telefoon, dan drukt niemand op de knop van de host. Dan gaat het vanzelf verder. */
const hostWeg = () => { const S = spel.S; if (nu === 'tel' && !breed.matches && !S.solo && !S.pauze && S.fase === 'deal' && !S.tot && Date.now() - S.van > 5000) spel.host({ t: 'verder' }); };
const loop = () => { spel.tik(); hostWeg(); if (el('auto').checked) bot(); if (vuil) { vuil = false; if (spel.S.fase === 'einde' && !spel.S.rang) spel.host({ t: 'rang', rang: rang.voeg(spel.S.sp.map(p => ({ id: p.naam, n: p.naam, w: p.win }))) }); vuil = false; const v = spel.beeld(); toneel.toon(v); tel.toon({ ...v, geheim: spel.geheim(v.kijker) }); regie.toon(); momenten(v); KLANK.muziek(v.pauze ? null : spel.muziek()); stip(); } };
/* het 3D-beeld van de stream laadt pas als je het voor het eerst ziet, dat scheelt geheugen op een telefoon */
let stream = null; function laadStream() { if (stream || !el('beeld').offsetWidth) return; stream = toneel.laad().then(() => setTimeout(() => el('laden').classList.add('klaar'), 250)).catch(e => { console.error(e); el('laden').textContent = 'Het 3D-beeld kon hier niet laden. Het spel zelf werkt wel.'; setTimeout(() => el('laden').remove(), 4000); }); }
setInterval(loop, 50); toneel.zetStand({ vorm: 'scene', host: 'gewoon', namen: true }); kiesOma(DEAL.oma, false); tab(breed.matches ? 'regie' : 'tel'); breed.onchange = () => tab(nu); addEventListener('resize', laadStream);
document.addEventListener('visibilitychange', () => { if (document.hidden && spel.S.solo && !spel.S.pauze && !['lobby', 'einde'].includes(spel.S.fase)) spel.host({ t: 'pauze', aan: true }); });
addEventListener('pointerdown', () => KLANK.wek()); KLANK.laad(); tel.laad().catch(e => { console.error(e); tel.e.classList.add('zonder3d'); });
window.deal = { kiesOma, spel, toneel, tel, regie, begin, vooruit, euro, tab, KLANK, laadStream, rang };
