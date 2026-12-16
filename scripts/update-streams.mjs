// Fetches the latest Twitch streams (VODs) of nabilkasmilive and writes data/streams.json.
// Also tries to write data/followers.json (total followers). Runs in a GitHub Action.
// Needs repository secrets TWITCH_CLIENT_ID and TWITCH_CLIENT_SECRET (from dev.twitch.tv).
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const LOGIN = 'nabilkasmilive';
const { TWITCH_CLIENT_ID: id, TWITCH_CLIENT_SECRET: secret } = process.env;
if (!id || !secret) { console.error('Missing TWITCH_CLIENT_ID / TWITCH_CLIENT_SECRET secrets.'); process.exit(1); }

const tokenRes = await fetch('https://id.twitch.tv/oauth2/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ client_id: id, client_secret: secret, grant_type: 'client_credentials' })
});
if (!tokenRes.ok) { console.error('Token request failed', tokenRes.status, await tokenRes.text()); process.exit(1); }
const { access_token } = await tokenRes.json();
const helix = async path => {
  const r = await fetch('https://api.twitch.tv/helix/' + path, { headers: { 'Client-Id': id, Authorization: 'Bearer ' + access_token } });
  if (!r.ok) throw new Error(path + ' -> ' + r.status + ' ' + await r.text());
  return r.json();
};

const user = (await helix('users?login=' + LOGIN)).data?.[0];
if (!user) { console.error('User not found'); process.exit(1); }

// keep the category text we already know for older streams (the videos API has no category)
let old = [];
try { old = JSON.parse(await readFile('data/streams.json', 'utf8')).streams || []; } catch {}
const known = new Map(old.map(s => [String(s.id), s]));

const dur = d => {
  const m = /(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?/.exec(d || '') || [];
  const h = +(m[1] || 0), min = +(m[2] || 0);
  return h + ':' + String(min).padStart(2, '0');
};

const vids = (await helix(`videos?user_id=${user.id}&type=archive&first=8`)).data || [];
const streams = vids.map(v => ({
  id: v.id,
  title: v.title,
  ...(known.get(v.id)?.game ? { game: known.get(v.id).game } : {}),
  date: v.created_at.slice(0, 10),
  duration: dur(v.duration),
  views: v.view_count
}));

await mkdir('data', { recursive: true });
if (streams.length) {
  await writeFile('data/streams.json', JSON.stringify({ updated: new Date().toISOString().slice(0, 10), streams }, null, 2) + '\n');
  console.log('Wrote', streams.length, 'streams');
} else {
  console.log('No streams returned; kept the old file.');
}

// best clips (Twitch returns them most-viewed first)
try {
  const c = (await helix(`clips?broadcaster_id=${user.id}&first=12`)).data || [];
  if (c.length) {
    const clips = c.map(x => ({
      id: x.id, url: x.url, title: x.title, thumb: x.thumbnail_url,
      views: x.view_count, date: x.created_at.slice(0, 10), duration: Math.round(x.duration), creator: x.creator_name
    }));
    await writeFile('data/clips.json', JSON.stringify({ updated: new Date().toISOString().slice(0, 10), clips }, null, 2) + '\n');
    console.log('Wrote', clips.length, 'clips');
  } else console.log('No clips returned; kept the old file.');
} catch (e) { console.log('Clips not available:', e.message); }

try {
  const f = await helix('channels/followers?broadcaster_id=' + user.id + '&first=1');
  if (typeof f.total === 'number') {
    await writeFile('data/followers.json', JSON.stringify({ count: f.total, updated: new Date().toISOString().slice(0, 10) }, null, 2) + '\n');
    console.log('Followers', f.total);
  }
} catch (e) { console.log('Follower count not available:', e.message); }
