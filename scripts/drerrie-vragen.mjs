// Startlijst van "De Slimste Drerrie" versleutelen of weer openen. De repo is openbaar, dus zet NOOIT vragen.txt in de repo.
//   DRERRIE_CODE=... node scripts/drerrie-vragen.mjs open  > vragen.txt
//   DRERRIE_CODE=... node scripts/drerrie-vragen.mjs dicht < vragen.txt
// Dit is alleen de lijst voor de allereerste keer. Daarna staan de vragen in de beveiligde database en pas je ze in het spel aan.
// Vorm: "# ronde 1" vraag | antwoord/ook goed   "# ronde 2" verband: a, b, c, d | verband: ... | verband: ...   "# finale" onderwerp | vijf antwoorden
import { readFileSync, writeFileSync } from 'node:fs';
const F = new URL('../games/drerrie/vragen.js', import.meta.url), code = (process.env.DRERRIE_CODE || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), N = 600000;
if (code.length < 12) { console.error('Zet DRERRIE_CODE (de regiecode).'); process.exit(1); }
const b64 = u => Buffer.from(u).toString('base64'), u = x => Buffer.from(x, 'base64');
const key = async (s, n) => crypto.subtle.deriveKey({ name: 'PBKDF2', salt: s, iterations: n, hash: 'SHA-256' }, await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
if (process.argv[2] === 'dicht') {
  const [r1, r2, r3] = readFileSync(0, 'utf8').split(/^# .*$/m).slice(1).map(x => x.trim());
  if (!r3) throw Error('Er moeten drie delen zijn.');
  const s = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(s, N), new TextEncoder().encode(JSON.stringify({ r1, r2, r3 })));
  writeFileSync(F, `// Versleutelde startlijst, zie scripts/drerrie-vragen.mjs\nwindow.DRERRIE_BANK=${JSON.stringify({ n: N, s: b64(s), iv: b64(iv), d: b64(d) })};\n`);
} else {
  const B = JSON.parse(readFileSync(F, 'utf8').match(/=(\{.*\});/)[1]);
  const L = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u(B.iv) }, await key(u(B.s), B.n), u(B.d))));
  console.log(`# ronde 1\n${L.r1}\n# ronde 2\n${L.r2}\n# finale\n${L.r3}`);
}
