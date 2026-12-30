// DE CAMERA'S: vijf vakken (host en vier spelers) onder in beeld, in elke ronde hetzelfde.
// Dit bestand start vanzelf, want ploeg.js laadt het. Een ronde hoeft alleen te zeggen wie wat doet:
//
//   import { cameras } from '../basis/camera.js?v=41';
//   cameras.namen(['Anas', 'Issam', 'Nabil', 'Dim'], 'nabilkasmilive');     // namen in de vakken; de host is standaard Nabil, met zijn Twitch-tag
//   cameras.rollen({ 0: 'Omschrijft', 1: 'Raadt' });              // deze spelers worden groot, met dit woordje erbij; {} = niemand
//   cameras.rollen({ 0: 'Beeldt uit', 1: 'Raadt' }, 0);           // tweede getal: deze speler wordt extra groot (samen met een hogere balk)
//   cameras.mic([false, true, true, true]);                       // wie is er te horen (stuurt ook 'piratenruzie:mic')
//   cameras.hoogte(.34);                                          // hoeveel van het scherm de balk krijgt (gewoon is .25)
//   cameras.stand('balk' | 'host' | 'uit');                       // alles, alleen de host in de hoek, of niets
//   cameras.ook(0, element);                                      // laat de camera van speler 0 óók in dit element zien
//
// Later op de site: cameras.zet(0, mediaStream) of dispatchEvent(new CustomEvent('piratenruzie:camera', { detail: { wie: 0, stroom } })).
// wie is 0 t/m 3 of 'host'. Zonder beeld staat de piraat van die speler in het vak.
// Tijdens een animatie (body.film of data-fase=film) verdwijnt de balk vanzelf en krijgt het spel het hele scherm.

const RIJ = [0, 1, 'host', 2, 3], html = document.documentElement;
const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/><path class="streep" d="M4 3 20 21"/></svg>';
const HOST = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="M22 214c0-52 34-76 78-76s78 24 78 76z" fill="#ff7d1a" stroke="#1d2150" stroke-width="7"/><circle cx="100" cy="88" r="46" fill="#ffd9b8" stroke="#1d2150" stroke-width="7"/><circle cx="84" cy="84" r="6" fill="#1d2150"/><circle cx="116" cy="84" r="6" fill="#1d2150"/><path d="M66 104c10-10 24-8 34 0 10-8 24-10 34 0-8 12-26 12-34 4-8 8-26 8-34-4z" fill="#5a3220"/><path d="M48 90C46 26 154 26 152 90" fill="none" stroke="#1d2150" stroke-width="11"/><rect x="36" y="76" width="22" height="36" rx="11" fill="#1d2150"/><rect x="142" y="76" width="22" height="36" rx="11" fill="#1d2150"/><path d="M152 110c0 22-16 30-34 30" fill="none" stroke="#1d2150" stroke-width="7" stroke-linecap="round"/><circle cx="114" cy="140" r="8" fill="#1d2150"/></svg>');
const HOSTS = { nabilkasmilive: { tag: 'tag-nabil.webp', kort: 'Nabil' } };      // hosts met een eigen tag (plaatje naast dit bestand); een andere naam komt er als gewone tekst
const el = (t, k, x) => { const e = document.createElement(t); if (k) e.className = k; if (x !== undefined) e.textContent = x; return e; };

const balk = el('section'); balk.id = 'camerabalk'; balk.setAttribute('aria-label', "Camera's van de host en de spelers");
const vak = {}, ook = {}; let eigen = null;
for (const wie of RIJ) {
  const k = el('button', 'kamera ' + (wie === 'host' ? 'thost' : 't' + (wie >> 1))), v = el('video'), img = el('img'), mic = el('span', 'mic'), rol = el('i', 'rol'), naam = el('b', '', wie === 'host' ? 'Host' : `Speler ${wie + 1}`);
  k.type = 'button'; k.dataset.wie = wie; v.muted = v.autoplay = v.playsInline = true; v.hidden = true; img.alt = ''; if (wie === 'host') img.src = HOST; mic.innerHTML = MIC; k.append(img, v, mic, rol, naam); k.onclick = () => proberen(wie);
  vak[wie] = { k, v, img, rol, naam, stroom: null }; ook[wie] = []; balk.append(k);
}
const hostnaam = n => { if (!n || n === 'Host') n = 'nabilkasmilive'; const b = vak.host.naam, h = HOSTS[n.toLowerCase().replace(/[^a-z0-9]/g, '')]; b.dataset.naam = n; b.classList.toggle('tag', !!h); if (h) { const i = el('img'); i.src = new URL(h.tag, import.meta.url).href; i.alt = ''; b.replaceChildren(i, el('span', '', h.kort)); } else b.textContent = n; };
const label = wie => { const q = vak[wie]; q.k.setAttribute('aria-label', `${q.naam.dataset.naam || q.naam.textContent}${q.rol.textContent ? ', ' + q.rol.textContent : ''}. ${q.stroom ? 'Camera aan' : 'Camera uit. Tik om je eigen camera te proberen'}`); };
const toonStroom = (v, s) => { v.hidden = !s; if (v.srcObject !== s) v.srcObject = s; if (s) v.play?.().catch(() => {}); };

/* Uitproberen op deze pagina: tik op een vak en je ziet daar je eigen camera. Nog een keer tikken zet hem uit. */
async function proberen(wie) {
  const q = vak[wie]; if (q.stroom && q.stroom !== eigen) return;
  if (q.stroom) { cameras.zet(wie, null); if (eigen && !RIJ.some(w => vak[w].stroom === eigen)) { eigen.getTracks().forEach(t => t.stop()); eigen = null; } return; }
  try { eigen ||= await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 960 }, facingMode: 'user' }, audio: false }); q.k.classList.add('spiegel'); cameras.zet(wie, eigen); }
  catch (e) { const oud = q.rol.textContent; q.rol.textContent = e?.name === 'NotFoundError' ? 'Geen camera gevonden' : 'Sta je camera toe en tik nog eens'; q.k.classList.add('fout'); setTimeout(() => { q.rol.textContent = oud; q.k.classList.remove('fout'); }, 3500); }
}

export const cameras = {
  zet(wie, stroom) { const q = vak[wie]; if (!q) return; q.stroom = stroom || null; if (!stroom) q.k.classList.remove('spiegel'); toonStroom(q.v, q.stroom); q.k.classList.toggle('beeld', !!stroom); ook[wie].forEach(o => { toonStroom(o.v, q.stroom); o.e.classList.toggle('beeld', !!stroom); o.v.classList.toggle('spiegel', q.k.classList.contains('spiegel')); }); label(wie); },
  namen(vier, host) { vier.forEach((n, i) => { if (vak[i].naam.textContent !== n) { vak[i].naam.textContent = n; label(i); } }); if (host) { hostnaam(host); label('host'); } },
  rollen(wat = {}, ster = null) { let een = false; for (const w of RIJ) { const t = wat[w], q = vak[w]; een ||= t !== undefined; q.k.classList.toggle('bezig', t !== undefined); q.k.classList.toggle('ster', w === ster); if (!q.k.classList.contains('fout')) q.rol.textContent = t || ''; label(w); } balk.classList.toggle('iemand', een); balk.classList.toggle('metster', ster !== null); },
  mic(aan) { dispatchEvent(new CustomEvent('piratenruzie:mic', { detail: { aan } })); },
  hoogte(f = .25) { html.style.setProperty('--camf', f); },
  stand(s) { html.dataset.cams = s; },
  ook(wie, e) { const v = el('video', 'ook'); v.muted = v.autoplay = v.playsInline = true; e.prepend(v); ook[wie].push({ v, e }); toonStroom(v, vak[wie].stroom); },
  plaatjes(P) { for (let i = 0; i < 4; i++) if (P['p' + i]) vak[i].img.src = P['p' + i]; },
  in(e) { e.append(balk); balk.classList.add('los'); html.classList.remove('metcams'); RIJ.forEach(w => { vak[w].k.disabled = true; }); },          // los in een pagina, niet als balk onderin (basispagina)
};
addEventListener('piratenruzie:camera', e => cameras.zet(e.detail.wie, e.detail.stroom));
addEventListener('piratenruzie:mic', e => { [0, 1, 2, 3].forEach(i => vak[i].k.classList.toggle('stil', e.detail.aan[i] === false)); });
addEventListener('piratenruzie:plaatjes', e => cameras.plaatjes(e.detail));
hostnaam();
{ const g = globalThis.PIRATENRUZIE; if (g?.namen) cameras.namen(g.namen.map(String), g.host); RIJ.forEach(label); }

const css = el('link'); css.rel = 'stylesheet'; css.href = new URL('camera.css?v=41', import.meta.url).href; css.onload = () => { if (!balk.classList.contains('los') && html.dataset.cams !== 'nooit') { html.append(balk); html.classList.add('metcams'); } }; document.head.append(css);
