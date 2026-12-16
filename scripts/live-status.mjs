// Checks whether nabilkasmilive is live on Twitch and writes data/live.json.
// Only rewrites the file when something changed, so the repo isn't flooded with commits.
// Needs repository secrets TWITCH_CLIENT_ID and TWITCH_CLIENT_SECRET.
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const LOGIN = 'nabilkasmilive';
const { TWITCH_CLIENT_ID: id, TWITCH_CLIENT_SECRET: secret } = process.env;
if (!id || !secret) { console.error('Missing TWITCH_CLIENT_ID / TWITCH_CLIENT_SECRET secrets.'); process.exit(1); }

const tokenRes = await fetch('https://id.twitch.tv/oauth2/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ client_id: id, client_secret: secret, grant_type: 'client_credentials' })
});
if (!tokenRes.ok) { console.error('Token request failed', tokenRes.status); process.exit(1); }
const { access_token } = await tokenRes.json();

const r = await fetch('https://api.twitch.tv/helix/streams?user_login=' + LOGIN, {
  headers: { 'Client-Id': id, Authorization: 'Bearer ' + access_token }
});
if (!r.ok) { console.error('streams ->', r.status, await r.text()); process.exit(1); }
const s = (await r.json()).data?.[0];
const now = s && s.type === 'live'
  ? { live: true, title: s.title, game: s.game_name, started: s.started_at }
  : { live: false };

let old = null;
try { old = JSON.parse(await readFile('data/live.json', 'utf8')); } catch {}
const same = old && old.live === now.live && (old.title || '') === (now.title || '') && (old.game || '') === (now.game || '');
if (same) { console.log('No change:', now.live ? 'live' : 'offline'); process.exit(0); }

await mkdir('data', { recursive: true });
await writeFile('data/live.json', JSON.stringify(now, null, 2) + '\n');
console.log('Updated:', now.live ? 'LIVE - ' + now.title : 'offline');
