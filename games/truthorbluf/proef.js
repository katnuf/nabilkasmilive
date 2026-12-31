// DE PROEFVERSIE (?demo): telefoon, stream en knoppen op één pagina, zonder inloggen en zonder camera's. Zelfde regels en zelfde beeld als het echte spel.
import { maakSpel } from './regels.js?v=1';
import { maakToneel, muziekVoor } from './toneel.js?v=1';
import { maakTelefoon } from './telefoon.js?v=1';
import { maakRegie } from './regie.js?v=1';
import { maakBot } from './bots.js?v=1';
import { maak, zie } from './gedeeld.js?v=1';
import * as KLANK from './klank.js?v=1';
const el = id => document.getElementById(id), q = new URLSearchParams(location.search), NAMEN = ['Anas', 'Ravi', 'Sam', 'Noor', 'Yassin', 'Lotte', 'Kees', 'Dina', 'Bram', 'Soraya', 'Timo', 'Amira', 'Joris', 'Fatima', 'Levi', 'Zoë'];
let vuil = true, tel = null, samen = false, geluid = true; const spel = maakSpel({ wijzig: () => { vuil = true; } }), S = spel.S, v0 = () => spel.beeld();
const wie = v => { const w = el('wieS').value; if (v.a === undefined) return 0; if (w === 'bluft') return v.kijker ?? v.a; if (w === 'kiest') return v.kiezer ?? v.b; if (w === 'kijkt') { const i = v.spelers.findIndex((p, k) => k !== v.a && k !== v.b); return i < 0 ? 0 : i; } return 0; };
const bot = maakBot(spel, i => i !== wie(v0())), toneel = maakToneel(el('pbox'), { vorm: 'lig', host: true });
const mensen = () => NAMEN.slice(0, +el('maatS').value).map((naam, id) => ({ naam, id })), start = () => { KLANK.wek(); spel.begin(mensen(), 0); };
const regie = maakRegie(el('regie'), { spel, start }); regie.$('spelT').textContent = 'Op de site kies je hier wie er meedoen. In deze proef kies je alleen het aantal spelers.';
function bouwTel() { tel?.toneel.stop(); el('ptel').replaceChildren(); const startK = maak('button', 'kn', 'Start het toernooi'); startK.type = 'button'; startK.onclick = start; const voet = maak('div', 'voet'), t = maak('p', 'tip'); voet.append(t, startK); tel = maakTelefoon(el('ptel'), { doe: a => { const v = v0(); spel.doe(wie(v), a); }, host: !samen, samen, voet: v => { t.textContent = v.fase === 'winnaar' ? '' : `${v.zaal.length} spelers staan klaar.`; startK.textContent = v.fase === 'winnaar' ? 'Nog een keer' : 'Start het toernooi'; startK.onclick = v.fase === 'winnaar' ? () => spel.host({ t: 'lobby' }) : start; return [voet]; }, geluidKnop: { aan: () => geluid, wissel: zetGeluid } }); tel.laad(); vuil = true; }
function zetGeluid() { geluid = !geluid; KLANK.wek(); KLANK.stil(!geluid); el('geluidK').setAttribute('aria-pressed', geluid); }
const kijk = k => { document.body.dataset.kijk = k; for (const b of document.querySelectorAll('[data-kijk]')) if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', b.dataset.kijk === k); toneel.maat(); tel?.toneel.maat(); }; for (const b of document.querySelectorAll('nav [data-kijk]')) b.onclick = () => kijk(b.dataset.kijk);
el('geluidK').onclick = zetGeluid; el('maatS').onchange = () => { if (S.fase !== 'lobby') spel.host({ t: 'lobby' }); vuil = true; }; el('wieS').onchange = () => { vuil = true; }; el('samenK').onclick = () => { samen = !samen; el('samenK').setAttribute('aria-pressed', samen); bouwTel(); };
el('naarFin').onclick = () => { KLANK.wek(); if (S.fase === 'lobby') { const i = S.inst.intro; S.inst.intro = false; start(); S.inst.intro = i; } for (let n = 0; n < 400; n++) { const v = v0(); if (v.fase === 'winnaar' || (v.finale && v.fase === 'schema')) break; if (['praat', 'haast'].includes(v.fase)) spel.host({ t: 'kies', ruil: (v.a === 0 || v.b === 0) && S.geld !== 0 }); else spel.host({ t: 'verder' }); } vuil = true; };
function rond() { const v = v0(); v.zaal = mensen().map(p => ({ naam: p.naam })); v.host = 'Nabil'; const i = wie(v); toneel.toon(v); tel.toon({ ...v }, S.fase === 'lobby' ? null : i, S.fase === 'lobby' ? null : spel.geheim(i)); regie.toon(); KLANK.muziek(muziekVoor(v)); }
bouwTel(); toneel.laad(); KLANK.laad(); kijk('tel'); addEventListener('pointerdown', () => KLANK.wek()); addEventListener('keydown', () => KLANK.wek());
setInterval(() => { spel.tik(); bot(); if (vuil) { vuil = false; rond(); } }, 60); setInterval(() => { vuil = true; }, 2500);
window.tob = { spel, toneel, get tel() { return tel; }, regie, start, kijk };
