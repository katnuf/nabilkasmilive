/* Gedeeld door de studio van Nabil, het invulscherm en het scherm van de gast: logo en camera's. */
import { LOGO } from './config.js?v=2';
export const $ = id => document.getElementById(id);
export function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k === 'class' ? n.className = v : k === 'html' ? n.innerHTML = v : k in n ? n[k] = v : n.setAttribute(k, v);
  n.append(...kids.filter(k => k != null && k !== false)); return n;
}
/* Tot er een echt logo is, staat de naam er in letters. */
export const logo = () => LOGO ? el('img', { class: 'logo', src: LOGO + '?v=2', alt: 'Verhalen van kijkers' }) : el('div', { class: 'logo tekst' }, el('b', {}, 'Verhalen'), el('span', {}, 'van kijkers'));
document.querySelectorAll('[data-logo]').forEach(p => p.append(logo()));
let mt; export function meld(t) { document.querySelector('.melding')?.remove(); clearTimeout(mt); document.body.append(el('div', { class: 'melding', role: 'status' }, t)); mt = setTimeout(() => document.querySelector('.melding')?.remove(), 7000); }
export const film = (v, s) => { if (v.srcObject !== s) v.srcObject = s || null; v.hidden = !s; if (s && v.paused) v.play().catch(() => { }); };
const GELUID = { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, BEELD = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } };
const bij = id => id ? { deviceId: { exact: id } } : {};
export const openCam = (cam, mic) => navigator.mediaDevices.getUserMedia({ video: { ...BEELD, ...(cam ? bij(cam) : { facingMode: 'user' }) }, audio: { ...GELUID, ...bij(mic) } });
export const openBeeld = cam => navigator.mediaDevices.getUserMedia({ video: { ...BEELD, ...bij(cam) } });
export const openMic = mic => navigator.mediaDevices.getUserMedia({ audio: { ...GELUID, ...bij(mic) } });
export const camFout = (e, wat = 'camera of microfoon') => ({
  NotAllowedError: `Je browser blokkeert je ${wat}. Klik op het slotje naast de link, zet hem op toestaan en probeer het opnieuw.`,
  NotFoundError: `Ik vind geen ${wat}. Sluit hem aan en probeer het opnieuw.`,
  NotReadableError: `Je ${wat} is in gebruik door een ander programma. Sluit dat programma en probeer het opnieuw.`,
  OverconstrainedError: 'Deze camera of microfoon is er niet meer. Kies een andere.'
}[e?.name] || `Je ${wat} kon niet worden gestart. Open de site in Chrome, Safari of Edge en probeer het opnieuw.`);
