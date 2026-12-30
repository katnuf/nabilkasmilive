// De proefversie: telefoon, stream en regie op één pagina, zonder inloggen en zonder andere spelers. De computer speelt wie er niet is.
// Op de site: host.js en speler.js (een stream met Nabil) en kamer.js (zonder host, met je vrienden op je telefoon).
import { maakSpel, maakBot } from './regels.js?v=43';
import { maakToneel, maak } from './toneel.js?v=43';
import { maakTelefoon } from './telefoon.js?v=43';
import { maakRegie } from './regie.js?v=43';
import { maakPop } from './poppen.js?v=43';
import * as KLANK from './klank.js?v=43';
const el = id => document.getElementById(id), lees = k => { try { return JSON.parse(localStorage.getItem('letterkapper-' + k)); } catch { return null; } }, zet = (k, v) => { try { localStorage.setItem('letterkapper-' + k, JSON.stringify(v)); } catch { } };
let vuil = true, ikBen = 0; const spel = maakSpel({ wijzig: () => { vuil = true; }, gehad: lees('gehad') || [], bewaar: l => zet('gehad', l) }), S = spel.S, bot = maakBot(spel), klein = matchMedia('(max-width:899px)'); S.inst.bot = [false, true, true, true];
{ const o = lees('proef'); if (o) { const b = o.inst?.bot; Object.assign(S.inst, o.inst); if (b?.length !== 4) S.inst.bot = [false, true, true, true]; if (o.spelers?.length === 4) Object.assign(S, { spelers: o.spelers, team: o.team, host: o.host }); } }
const bewaar = () => zet('proef', { inst: S.inst, spelers: S.spelers, team: S.team, host: S.host });

/* tik op een camera om je eigen camera daar te proberen */
let stroom = null, mT; const melding = t => { el('melding').textContent = t; el('melding').classList.add('aan'); clearTimeout(mT); mT = setTimeout(() => el('melding').classList.remove('aan'), 4200); };
async function klikCam(id, c) {
  const oud = c.querySelector('video'); if (oud) { oud.srcObject.getTracks().forEach(t => t.stop()); oud.remove(); stroom = null; return; }
  try { if (!navigator.mediaDevices?.getUserMedia) throw Error(); stroom?.getTracks().forEach(t => t.stop()); document.querySelectorAll('.cam video').forEach(v => v.remove()); stroom = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 960 }, facingMode: 'user' }, audio: false }); const v = document.createElement('video'); v.muted = v.autoplay = v.playsInline = true; v.className = 'spiegelbeeld'; v.srcObject = stroom; c.firstChild.append(v); v.play().catch(() => { }); }
  catch (e) { melding(e?.name === 'NotFoundError' ? 'Er is geen camera gevonden.' : 'Je eigen camera proberen kan hier niet. In de Claude-app op je telefoon werkt dat niet, in een browser op je computer wel.'); }
}

/* ---------- de telefoon ---------- */
const start = () => { KLANK.wek(); spel.begin(); }, wissel = maak('div', 'spelerkeus'), startK = maak('button', 'groot', 'Start het spel'); startK.type = 'button'; startK.onclick = start;
const wie = [0, 1, 2, 3].map(i => { const b = maak('button', 't' + (i >> 1)), m = new Image(); b.type = 'button'; m.src = `beeld/p${i}_rust.webp`; m.alt = ''; b.append(m, maak('span')); b.onclick = () => { const n = [...S.inst.bot]; if (!n[ikBen]) n[ikBen] = true; n[i] = false; ikBen = i; spel.host({ t: 'inst', w: { bot: n } }); bewaar(); tel.zet(i); tel.opnieuw(); }; wissel.append(b); return b; });
const uitleg = maak('p', 'uitleg', 'Kies wie jij bent. De computer speelt de rest.'), stapel = maak('div', 'stapelp'); stapel.append(uitleg, wissel, startK);
const voet = v => { wie.forEach((b, i) => { b.setAttribute('aria-pressed', i === tel.wie); b.lastChild.textContent = v.spelers[i]; }); startK.textContent = v.fase === 'einde' ? 'Nog een keer' : 'Start het spel'; uitleg.hidden = wissel.hidden = v.fase === 'einde'; return [stapel]; };
let geluid = lees('geluid') ?? true; const tel = maakTelefoon(el('mobiel'), { doe: a => { KLANK.wek(); spel.doe(a); }, cam: id => maakPop(id).e, voet, geluidKnop: { aan: () => geluid, wissel: () => { geluid = !geluid; zet('geluid', geluid); KLANK.wek(); KLANK.stil(!geluid); return geluid; } } }); KLANK.stil(!geluid);

/* ---------- de stream en de regie ---------- */
const toneel = maakToneel(el('box'), { cam: id => maakPop(id).e, klikCam }), regie = maakRegie(el('regie'), { spel, toneel, bewaar }); let opTel = true, streamAan = false;
function schik() { // op een telefoon staat er steeds één beeld aan; het andere slaapt, dan blijft het licht. Geluid komt altijd maar uit één beeld.
  el('zaal').classList.toggle('tel_', opTel); el('mobiel').hidden = !opTel; el('regie').hidden = opTel; el('tabT').setAttribute('aria-selected', opTel); el('tabR').setAttribute('aria-selected', !opTel); const stream = !klein.matches || !opTel;
  tel.toneel.zet({ slaap: !opTel, stil: stream }); toneel.zet({ slaap: !stream, stil: !stream }); if (stream && !streamAan) { streamAan = true; toneel.laad().catch(e => console.error(e)); } vuil = true;
}
el('tabT').onclick = () => { opTel = true; schik(); }; el('tabR').onclick = () => { opTel = false; schik(); }; klein.onchange = schik;
let volg = -1; setInterval(() => {
  spel.tik(); bot(); const loopt = ['raad', 'laden', 'lade'].includes(S.fase); if (!vuil && !loopt) return; const v = spel.beeld(), was = vuil; vuil = false;
  if (S.stap !== volg) { volg = S.stap; if (['klaar', 'raad', 'laden'].includes(S.fase) && !S.inst.bot[spel.wie()]) { tel.zet(spel.wie()); ikBen = tel.wie; } }      // speel je er meer dan een, dan springt de telefoon naar wie aan de beurt is
  if (was) { regie.toon(); KLANK.muziek(spel.muziek()); } if (!toneel.st.slaap) toneel.toon(v); if (!tel.toneel.st.slaap) tel.toon(v);
}, 50);
toneel.zet({}); tel.zet(0); schik(); addEventListener('pointerdown', () => KLANK.wek()); KLANK.laad();
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,select,textarea')) return; if (S.fase === 'raad') { const c = e.key === 'Enter' ? '⏎' : e.key === 'Backspace' ? '⌫' : /^[a-z]$/i.test(e.key) ? e.key.toLowerCase() : ''; if (c) { e.preventDefault(); KLANK.wek(); tel.toets(c); } } else if (e.key === ' ' && !e.target.closest?.('button')) { e.preventDefault(); spel.host({ t: 'verder' }); } });
tel.laad().catch(e => { console.error(e); }).finally(() => el('laadt').classList.add('klaar'));
window.letterkapper = { spel, toneel, tel, regie };
