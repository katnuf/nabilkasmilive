// Klein gereedschap voor de kant van Nabil en die van de speler.
export const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
export const maak = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; if (x !== undefined) e.textContent = x; return e; };
export const klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const kast = o => ({ get: k => { try { return JSON.parse(o.getItem(k)); } catch { return null; } }, set: (k, v) => { try { v === null ? o.removeItem(k) : o.setItem(k, JSON.stringify(v)); } catch { } } });
export const TEAM = ['De Krulsnorren', 'De Borstelsnorren'];
/* de rondes op volgorde. map = waar hij staat; Telepathie en de finale delen er een */
export const RONDES = [
  { nr: 1, naam: 'Telepathie', map: 'r1', wat: 'Typ hetzelfde als je maatje, zonder overleg.' },
  { nr: 2, naam: 'Tong Verloren', map: 'r2', wat: 'Je mic gaat uit. Beeld het woord uit voor je maatje.' },
  { nr: 3, naam: 'Ooglapjes', map: 'r3', wat: 'De een stuurt, maar ziet niets. De ander roept waar je heen moet.' },
  { nr: 4, naam: 'Het verboden woord', map: 'r4', wat: 'Leg uit wat je ziet, maar zeg nooit het woord zelf.' },
  { nr: 5, naam: 'Aura farm', map: 'r5', wat: 'Bied tegen elkaar op en maak het daarna waar.' },
  { nr: 6, naam: 'De finale', map: 'r1', wat: 'Elke kokosnoot is één schot. Tegelijk loslaten!' },
];

/* camera en microfoon: allebei verplicht. Telefoons geven 4:3, dan staat er meer van je gezicht in beeld. */
export async function openCam(cam, mic) {
  const s = await navigator.mediaDevices.getUserMedia({
    video: { width: { ideal: 960 }, height: { ideal: matchMedia('(pointer:coarse)').matches ? 720 : 540 }, frameRate: { ideal: 30, max: 30 }, ...(cam ? { deviceId: { exact: cam } } : { facingMode: 'user' }) },
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, ...(mic ? { deviceId: { exact: mic } } : {}) }
  });
  if (!s.getVideoTracks().length || !s.getAudioTracks().length) { s.getTracks().forEach(t => t.stop()); throw new DOMException('', 'NotFoundError'); }
  return s;
}
export const camFout = e => ({
  NotAllowedError: 'Je browser blokkeert je camera of microfoon. Klik op het slotje of camera-icoon naast de link, zet camera én microfoon op toestaan en probeer het opnieuw.',
  NotFoundError: 'Ik vind geen camera of microfoon. Sluit ze aan en probeer het opnieuw.',
  NotReadableError: 'Je camera is al in gebruik door een ander programma. Sluit dat programma en probeer het opnieuw.',
  OverconstrainedError: 'Deze camera of microfoon is er niet meer. Kies een andere.'
}[e?.name] || 'Je camera en microfoon konden niet worden gestart. Open de link in Chrome, Safari of Edge en probeer het opnieuw.');
/* Beeld begrenzen, zodat de verbinding soepel blijft. lijst = [kbps, hoogte] per video, in de volgorde waarin ze zijn toegevoegd. */
export function begrens(pc, lijst) {
  let v = 0;
  for (const t of pc.getTransceivers()) {
    const s = t.sender, video = t.receiver.track.kind === 'video', [kbps, h] = video ? lijst[v++] || lijst.at(-1) : [40, 0]; if (!s.track) continue;
    const p = s.getParameters(); if (!p.encodings?.length) continue; const e = p.encodings[0]; e.maxBitrate = kbps * 1000;
    if (video) { e.maxFramerate = 24; const m = s.track.getSettings(), y = Math.min(m.width || m.height || h, m.height || h); if (y > h) e.scaleResolutionDownBy = y / h; else delete e.scaleResolutionDownBy; }
    s.setParameters(p).catch(e => console.warn('Begrens:', e));
  }
}
export function speel(v, s) { if (!v) return; if (v.srcObject !== s) v.srcObject = s; if (s && v.paused) v.play().catch(() => { }); }
