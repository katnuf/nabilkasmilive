// Het scherm van een testspeler, in een los venster. Praat met het venster van Nabil via BroadcastChannel, zonder camera en zonder inloggen.
import { maakScherm } from './scherm.js?v=42';
export default function (plek) {
  const k = new BroadcastChannel('piratenruzie-test'), stuur = m => k.postMessage({ ...m, naar: 'host', plek }), root = document.getElementById('speel');
  document.getElementById('open').hidden = true; root.hidden = false; document.body.classList.add('opTelefoon'); document.title = `Testspeler ${plek + 1} – Piratenruzie`;
  const S = maakScherm(root, { doe: (w, x, moment) => stuur({ t: 'doe', w, x, op: moment ? performance.timeOrigin + moment : Date.now() }), mic: true }); S.wacht('Zoekt het spelscherm…');
  /* geopend vanuit het spel? Dan zie je hier ook het beeld van het spel, als deze speler dat mag zien */
  let doek = null; setInterval(() => { try { const d = opener?.PIRAAT_HOST?.beeld || null; if (d !== doek) { doek = d; S.video.srcObject = d ? new MediaStream([d.spoor()]) : null; } } catch { } }, 600);
  k.onmessage = ({ data: m }) => { if (m?.naar !== plek) return; if (m.t === 'S') S.toon(m); if (m.t === 'roep') S.roep(m.x, m.mis); if (m.t === 'weg' || m.t === 'klaar') S.wacht('Deze plek speelt niet mee'); };
  stuur({ t: 'hoi' }); setInterval(() => stuur({ t: 'hoi' }), 1500); addEventListener('pagehide', () => stuur({ t: 'dag' }));
}
