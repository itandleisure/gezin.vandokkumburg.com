// Dagstart: elke ochtend een melding met hoeveel to-do's er per project open staan (notes met project) en wat er
// vandaag op de planning staat (due_on). Alleen voor wie het aanzet in dagstart_prefs (standaard 08:00, binnen 2 uur).
// Privé to-do's tellen alleen mee voor de maker. Alleen projectnamen en aantallen, geen titels (vergrendeld scherm). Opent /#meer.
// Aparte functie naast gezond-push, met hetzelfde VAPID-sleutelpaar (push_keys) en dezelfde abonnementen (push_subscriptions).
// pg_cron roept ?action=run elke 10 minuten aan (job 'dagstart-push'). verify_jwt uit; doet niets anders dan meldingen sturen.
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } });
type Sub = { endpoint: string; owner: string; p256dh: string; auth: string };

function madrid(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(now).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}

async function run() {
  const { day, hour } = madrid();
  const { data: prefs, error } = await db.from('dagstart_prefs').select('owner, at_hour').eq('push', true);
  if (error || !prefs?.length) return { day, hour, sent: {} };
  const due = prefs.filter(p => hour >= p.at_hour && hour < p.at_hour + 2);
  if (!due.length) return { day, hour, sent: {} };
  const { data: k } = await db.from('push_keys').select('public_key, private_key').eq('id', 1).single();
  webpush.setVapidDetails('https://gezin.vandokkumburg.com', k!.public_key, k!.private_key);
  const [{ data: subs }, { data: notes, error: e2 }] = await Promise.all([
    db.from('push_subscriptions').select('*').in('owner', due.map(p => p.owner)),
    db.from('notes').select('project, due_on, owner, private').eq('done', false)
  ]);
  if (e2) throw e2;
  const out: Record<string, string> = {};
  for (const p of due) {
    const mine = ((subs || []) as Sub[]).filter(s => s.owner === p.owner);
    if (!mine.length) continue;
    const zicht = (notes || []).filter(n => !n.private || n.owner === p.owner);
    const nu = zicht.filter(n => n.due_on && n.due_on <= day).length;
    const per = new Map<string, number>();
    for (const n of zicht) { const key = (n.project || '').trim(); if (key) per.set(key, (per.get(key) || 0) + 1); }
    if (!nu && !per.size) continue;   // niets open: geen melding
    const regels = [...per.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'nl')).map(([key, n]) => `${key}: ${n} open`);
    const body = [nu ? `Vandaag op de planning: ${nu}` : '', ...regels].filter(Boolean).join('\n');
    const { error: dup } = await db.from('push_log').insert({ owner: p.owner, day, kind: 'dagstart' });
    if (dup) continue; // vandaag al gestuurd
    for (const s of mine) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ title: '☀️ Dagstart', body, url: '/#meer', tag: 'dagstart' }), { TTL: 4 * 3600, urgency: 'normal' });
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await db.from('push_subscriptions').delete().eq('endpoint', s.endpoint);
        console.error('push mislukt', code, String(e));
      }
    }
    out[p.owner] = 'dagstart';
  }
  return { day, hour, sent: out };
}

Deno.serve(async req => {
  if (new URL(req.url).searchParams.get('action') !== 'run') return json({ error: 'onbekende actie' }, 400);
  try { return json(await run()); } catch (e) { console.error(e); return json({ error: String(e) }, 500); }
});
