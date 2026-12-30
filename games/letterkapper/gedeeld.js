// Klein gereedschap voor de host, de spelers en de kamer. De camera-functies zijn dezelfde als in Piratenruzie.
export const klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const kast = naam => { let o = null; try { o = self[naam]; } catch { } return { get: k => { try { return JSON.parse(o.getItem(k)); } catch { return null; } }, set: (k, v) => { try { v === null ? o.removeItem(k) : o.setItem(k, JSON.stringify(v)); } catch { } } }; };
export const COMPUTER = ['Kuif', 'Lok', 'Krul', 'Pluk'];      // zo heten de plekken die de computer speelt
/* wat betekenen de tegels? drie voorbeelden */
export function legenda() { const d = document.createElement('div'); d.className = 'legenda'; for (const [k, l, t] of [['goed', 'K', 'Letter staat goed'], ['bijna', 'A', 'Zit erin, andere plek'], ['niet', 'M', 'Zit er niet in']]) { const s = document.createElement('span'), v = document.createElement('i'), b = document.createElement('b'); v.className = 'vak ' + k; v.style.fontStyle = 'normal'; b.textContent = l; v.append(b); s.append(v, t); d.append(s); } return d; }
/* het scherm van je telefoon blijft aan */
export function wakker() { let slot = null; const pak = async () => { try { if (document.visibilityState === 'visible') slot = await navigator.wakeLock?.request('screen'); } catch { } }; pak(); document.addEventListener('visibilitychange', pak); return () => { document.removeEventListener('visibilitychange', pak); slot?.release?.(); }; }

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
/* Beeld begrenzen, zodat de verbinding soepel blijft. lijst = [kbps, hoogte] per video. */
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
