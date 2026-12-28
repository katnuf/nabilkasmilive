/* Pagina achter de links in de mails: account bevestigen of een nieuw wachtwoord kiezen. */
import { auth } from './kasmi.js?v=37';
import { applyActionCode, verifyPasswordResetCode, confirmPasswordReset } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';

const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), mode = q.get('mode'), code = q.get('oobCode');
function toon(kop, tekst, knop = true) { $('kop').textContent = kop; $('tekst').textContent = tekst; $('verder').hidden = !knop; }
function mis(e) {
  console.error(e);
  if (e?.code === 'auth/network-request-failed') toon('Geen verbinding', 'Check je internet en ververs deze pagina.', false);
  else if (mode === 'resetPassword') toon('Deze link werkt niet meer', 'Hij is al gebruikt of verlopen. Vraag bij Inloggen een nieuwe herstelmail aan.');
  else toon('Deze link is al gebruikt of verlopen', 'Heb je hem al eens geopend? Dan is je account gewoon bevestigd en kun je inloggen. Anders kun je na het inloggen een nieuwe mail aanvragen.');
}
try {
  if (!code) throw new Error('geen code');
  if (mode === 'resetPassword') {
    await verifyPasswordResetCode(auth, code);
    toon('Kies een nieuw wachtwoord', '', false); $('nieuwpw').hidden = false;
    $('nieuwpw').addEventListener('submit', async e => {
      e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true;
      try { await confirmPasswordReset(auth, code, e.target.pw.value); e.target.hidden = true; toon('Je wachtwoord is veranderd', 'Je kunt nu inloggen.'); }
      catch (f) { if (/weak-password|requirements/.test(f.code)) { $('tekst').textContent = 'Kies een sterker wachtwoord.'; b.disabled = false; } else { e.target.hidden = true; mis(f); } }
    });
  } else {
    await applyActionCode(auth, code);
    await auth.currentUser?.reload(); await auth.currentUser?.getIdToken(true);
    toon('Gelukt, strijder!', 'Je account is bevestigd. Je kunt nu meespelen tijdens de stream.');
  }
} catch (e) { mis(e); }
