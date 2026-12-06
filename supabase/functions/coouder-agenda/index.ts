// Agenda-abonnement voor Co-ouderschap: een iCal-feed (.ics) voor Apple Agenda.
// Aanroep: GET .../functions/v1/coouder-agenda?token=<token uit tabel agenda_feed>. verify_jwt staat uit,
// want Apple Agenda kan niet inloggen; de moeilijk te raden token in de link is de beveiliging.
// De token staat alleen in de database (agenda_feed, id 1), nooit in de repo. Nieuwe token = oude link werkt niet meer.
// ?wie=frans of ?wie=samantha geeft alleen de dagen van die ouder, zodat elk abonnement een eigen kleur kan krijgen
// (blauw Frans, terracotta Samantha). Zonder wie: alles in één agenda. Wissel en notitie staan bij wie ze die dag ophaalt.
// Zonder wie (de standaard, één link): per dag één hele-dag-regel, "🔵 Frans", "🟠 Samantha" of "🔁 Wissel 14:00: Frans → Samantha", met een notitie erachter.
// Met wie (oude links, twee agenda's): hele-dag-blokken "Kinderen bij Frans/Samantha", een afspraak om 14:00 op elke wisseldag, en de notities.
// base(), who() en morning() rekenen precies zoals in coouder.js: pas die twee samen aan.
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

// ---- zelfde ritme als coouder.js ----
const PARENTS: Record<string, string> = { frans: 'Frans', samantha: 'Samantha' };
const START = '2026-12-04';
const BLOCKS: [string, string, string][] = [['2026-12-04', '2026-12-08', 'frans'], ['2026-12-09', '2026-12-12', 'samantha']];
const ANCHOR = '2026-12-13';
const pad = (n: number) => String(n).padStart(2, '0');
const parse = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d, 12)); };
const iso = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const addDays = (s: string, n: number) => { const d = parse(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const daysBetween = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 864e5);
const wd = (s: string) => (parse(s).getUTCDay() + 6) % 7; // ma = 0
const wk = (s: string) => Math.floor(daysBetween('2026-12-14', s) / 7);
const flip = (p: string) => (p === 'frans' ? 'samantha' : 'frans');
const ritme = (d: string) => { const w = wd(d), a = w <= 1 || w >= 4 ? 'frans' : 'samantha'; return wk(d) % 2 === 0 ? a : flip(a); }; // 2-2-3
type Row = { day: string; parent: string | null; morning: string | null; note: string };
function base(day: string): string | null {
  if (day < START) return null;
  for (const [a, b, p] of BLOCKS) if (day >= a && day <= b) return p;
  if (day <= ANCHOR) return 'frans';
  return ritme(day);
}
const who = (day: string, rows: Map<string, Row>) => { const r = rows.get(day); return r && PARENTS[r.parent ?? ''] ? r.parent! : base(day); };
const morning = (day: string, rows: Map<string, Row>) => { const r = rows.get(day); return r && PARENTS[r.morning ?? ''] ? r.morning! : who(addDays(day, -1), rows); };

// ---- iCal ----
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const enc = new TextEncoder();
function fold(line: string) { // regels van max 75 bytes, vervolg begint met een spatie
  const out: string[] = []; let cur = '', n = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; n = 0; }
    cur += ch; n += b;
  }
  out.push(cur); return out.join('\r\n ');
}
const ymd = (s: string) => s.replaceAll('-', '');
const nlDate = (s: string) => parse(s).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const VTZ = ['BEGIN:VTIMEZONE', 'TZID:Europe/Madrid',
  'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
  'END:VTIMEZONE'];
const ICON: Record<string, string> = { frans: '🔵', samantha: '🟠' };

export function feed(rowsList: Row[], today: string, stamp: string, wie = '') {
  const only = (p: string) => !PARENTS[wie] || p === wie; // ?wie=frans of samantha: alleen de dagen van die ouder (eigen kleur in Apple Agenda)
  const rows = new Map(rowsList.map(r => [r.day, r]));
  const from = addDays(today, -90) < START ? START : addDays(today, -90), to = addDays(today, 400);
  const ev: string[][] = [];
  const add = (uid: string, lines: string[]) => ev.push(['BEGIN:VEVENT', `UID:${uid}@gezin.vandokkumburg.com`, `DTSTAMP:${stamp}`, ...lines, 'END:VEVENT']);
  // Blokken: aaneengesloten nachten bij dezelfde ouder
  let blk: { p: string; a: string; b: string } | null = null;
  const flush = () => {
    if (!blk || !only(blk.p)) return;
    const n = daysBetween(blk.a, blk.b) + 1;
    add(`co-blok-${blk.a}`, ['DTSTART;VALUE=DATE:' + ymd(blk.a), 'DTEND;VALUE=DATE:' + ymd(addDays(blk.b, 1)),
      `SUMMARY:${ICON[blk.p]} Kinderen bij ${PARENTS[blk.p]}`,
      `DESCRIPTION:${esc(`${n} ${n === 1 ? 'nacht' : 'nachten'} bij ${PARENTS[blk.p]}. Wisselen altijd om 14:00: wie ze afgeeft brengt ze om 9:00 naar school, wie ze krijgt haalt ze om 14:00 op.`)}`,
      'TRANSP:TRANSPARENT']);
  };
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const p = who(d, rows); if (!p) continue;
    if (!PARENTS[wie]) { // één agenda voor iedereen: per dag één regel, kleur via het bolletje
      const m = morning(d, rows), sw = !!m && m !== p, school = wd(d) <= 4, note = rows.get(d)?.note;
      add(`co-dag-${d}`, ['DTSTART;VALUE=DATE:' + ymd(d), 'DTEND;VALUE=DATE:' + ymd(addDays(d, 1)),
        `SUMMARY:${esc((sw ? `🔁 Wissel 14:00: ${PARENTS[m!]} → ${PARENTS[p]}` : `${ICON[p]} ${PARENTS[p]}`) + (note ? ` · 📝 ${note}` : ''))}`,
        `DESCRIPTION:${esc((sw ? (school ? `${PARENTS[m!]} brengt de kinderen om 9:00 naar school, ${PARENTS[p]} haalt ze om 14:00 op.` : `Om 14:00 gaan de kinderen van ${PARENTS[m!]} naar ${PARENTS[p]}.`) : `De kinderen zijn vandaag en vannacht bij ${PARENTS[p]}.`) + (note ? `\nNotitie: ${note}` : ''))}`,
        'TRANSP:TRANSPARENT']);
      continue;
    }
    if (blk && blk.p === p) blk.b = d; else { flush(); blk = { p, a: d, b: d }; }
    // Wisseldag: 's ochtends bij de een, vanaf 14:00 bij de ander
    const m = morning(d, rows);
    if (m && m !== p && only(p)) {
      const school = wd(d) <= 4;
      add(`co-wissel-${d}`, [`DTSTART;TZID=Europe/Madrid:${ymd(d)}T140000`, `DTEND;TZID=Europe/Madrid:${ymd(d)}T141500`,
        `SUMMARY:🔁 Wissel → ${PARENTS[p]} (${school ? 'haalt om 14:00 bij school' : '14:00'})`,
        `DESCRIPTION:${esc(school ? `${PARENTS[m]} brengt ze om 9:00 naar school, ${PARENTS[p]} haalt ze om 14:00 op.` : `Om 14:00 gaan de kinderen van ${PARENTS[m]} naar ${PARENTS[p]}.`)}`,
        'TRANSP:TRANSPARENT']);
    }
    const note = rows.get(d)?.note;
    if (note && only(p)) add(`co-notitie-${d}`, ['DTSTART;VALUE=DATE:' + ymd(d), 'DTEND;VALUE=DATE:' + ymd(addDays(d, 1)),
      `SUMMARY:${esc('📝 ' + note)}`, `DESCRIPTION:${esc(`Co-ouderschap, ${nlDate(d)}. Kinderen vanaf 14:00 en 's nachts bij ${PARENTS[p]}.`)}`, 'TRANSP:TRANSPARENT']);
  }
  if (PARENTS[wie]) flush();
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Gezin Van Dokkumburg//Co-ouderschap//NL', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${PARENTS[wie] ? 'Kinderen bij ' + PARENTS[wie] : 'Co-ouderschap'}`, 'X-WR-TIMEZONE:Europe/Madrid', 'X-WR-CALDESC:Bij wie de kinderen zijn (uit de gezinsapp)',
    'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H', `X-APPLE-CALENDAR-COLOR:${wie === 'samantha' ? '#C4502B' : '#1D4E89'}`,
    ...VTZ, ...ev.flat(), 'END:VCALENDAR'];
  return lines.map(fold).join('\r\n') + '\r\n';
}

Deno.serve(async req => {
  const q = new URL(req.url).searchParams, token = q.get('token') ?? '', wie = q.get('wie') ?? '';
  if (token.length < 32) return new Response('Niet gevonden', { status: 404 });
  const { data: ok } = await db.from('agenda_feed').select('id').eq('token', token).maybeSingle();
  if (!ok) return new Response('Niet gevonden', { status: 404 });
  const { data, error } = await db.from('coouder_dagen').select('day, parent, morning, note');
  if (error) return new Response('Fout bij laden', { status: 500 });
  const now = new Date();
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(now);
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  return new Response(feed((data ?? []) as Row[], today, stamp, wie), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="co-ouderschap.ics"', 'Cache-Control': 'max-age=300' }
  });
});
