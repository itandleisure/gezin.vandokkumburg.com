// Tabblad Co-ouderschap (#coouder): bij wie zijn de kinderen op welke dag, Frans of Samantha.
// Basis is een vast ritme (base()): start vrijdag 4 december 2026 om 14:00, eerst twee blokken
// (4–8 dec Frans, 9–12 dec Samantha: Frans vertrekt do 10 dec vroeg, dus de wissel is woensdag 9 dec;
// hij komt za 12 dec 's nachts terug, dus zondag 13 dec terug naar hem), daarna vanaf ma 14 december 2-2-3 (VARIANTS[0]).
// Spelregel: wisselen altijd om 14:00. Wie ze afgeeft brengt ze om 9:00 naar school, wie ze krijgt haalt ze om 14:00 op.
// Een dag = bij wie de kinderen die nacht zijn. Een wisseldag is schuin gedeeld: linksboven wie ze 's ochtends had, rechtsonder wie ze ophaalt.
// Uitzonderingen (ruilen, kerst, oud en nieuw) staan per dag in de tabel `coouder_dagen`; die gaan voor het ritme.
// Tik op een dag: kies Frans, Samantha of "Volgens ritme", met een optionele notitie (bijv. "kerstavond").
// Gedeeld met het gezin. Afspraken zelf staan in Apple Agenda; dit is alleen wie de kinderen heeft.

export const PARENTS = { frans: 'Frans', samantha: 'Samantha' };
export const START = '2026-12-04';          // eerste dag van het schema (vrijdag 14:00 overdracht)
const BLOCKS = [['2026-12-04', '2026-12-08', 'frans'], ['2026-12-09', '2026-12-12', 'samantha']]
const ANCHOR = '2026-12-13';                // vanaf hier 2 op, 2 af; ANCHOR en de dag erna = Frans
const RITME = 'Volgens ritme';

const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const today = () => iso(new Date());

// Varianten om te vergelijken (alleen bekijken, niet opgeslagen). Allemaal gelijk t/m zo 13 dec; daarna het eigen ritme.
// Index 0 is het ritme dat nu geldt (2-2-3, gekozen door Frans op 4 dec 2026). Wissels bij 2-2-5-5, 2-2-3 en week om week om 14:00 bij school.
const wd = s => (parse(s).getDay() + 6) % 7;                    // ma = 0
const wk = s => Math.floor(daysBetween('2026-12-14', s) / 7);    // week 0 = ma 14 dec
const flip = p => (p === 'frans' ? 'samantha' : 'frans');
export const VARIANTS = [
  { name: '2-2-3', tag: 'Geldt nu',
    why: ['Week 1: ma-di Frans, wo-do Samantha, vr-zo Frans. Week 2 precies andersom.', 'Nooit langer dan 3 dagen zonder de kinderen, en om de week een heel weekend.', 'Wel elke week drie wissels (ma, wo, vr om 14:00) en geen vaste dagen.'],
    f: d => { const w = wd(d), a = w <= 1 || w >= 4 ? 'frans' : 'samantha'; return wk(d) % 2 === 0 ? a : flip(a); } },
  { name: '2 op, 2 af', tag: 'Om de 2 dagen',
    why: ['Om de 2 dagen gaan de kinderen naar de ander, ook in het weekend.', 'Je bent ze nooit langer dan 2 dagen kwijt.', 'De wisseldagen schuiven elke week op, en weekenden worden vaak gesplitst.'],
    f: d => (Math.floor(daysBetween(ANCHOR, d) / 2) % 2 === 0 ? 'frans' : 'samantha') },
  { name: '2-2-5-5', tag: 'Vaste dagen',
    why: ['Maandag en dinsdag altijd bij Frans, woensdag en donderdag altijd bij Samantha.', 'Het weekend (vrijdag 14:00 tot maandag 14:00) is om de week van één van jullie; de ander heeft dan een heel weekend vrij.', 'Wisselen om 14:00 bij school: elke woensdag, en om de week op vrijdag en maandag.'],
    f: d => { const w = wd(d); return w <= 1 ? 'frans' : w <= 3 ? 'samantha' : wk(d) % 2 === 0 ? 'samantha' : 'frans'; } },
  { name: 'Week om week', tag: 'Rustigst',
    why: ['Een hele week bij Frans, dan een hele week bij Samantha.', 'Wisselen één keer per week: vrijdag om 14:00, uit school.', 'Weinig gesleep met spullen, maar je bent de kinderen 7 dagen kwijt.'],
    f: d => (Math.floor(daysBetween('2026-12-18', d) / 7) % 2 === 0 ? 'samantha' : 'frans') }
];
let variant = 0; // welke variant er getoond wordt; alles behalve 0 is alleen een voorbeeld

// Het vaste ritme zonder uitzonderingen; null vóór de start
export function base(day, v = variant) {
  if (day < START) return null;
  for (const [a, b, p] of BLOCKS) if (day >= a && day <= b) return p;
  if (day <= ANCHOR) return 'frans';
  return VARIANTS[v].f(day);
}
// Wie heeft de kinderen op `day`: eerst een uitzondering uit de tabel, anders het ritme.
// In een voorbeeldvariant tellen de uitzonderingen niet mee, zodat je het kale ritme ziet.
export function who(day, rows) {
  const r = variant ? null : rows.find(x => x.day === day);
  return r && PARENTS[r.parent] ? r.parent : base(day);
}
// Wie had ze 's ochtends (brengt om 9:00): zelf gekozen (`morning`), anders wie ze de nacht ervoor had
export function morning(day, rows) {
  const r = variant ? null : rows.find(x => x.day === day);
  return r && PARENTS[r.morning] ? r.morning : who(addDays(day, -1), rows);
}
// Keuzes per dag: [tekst, ochtend, middag en nacht]
const CHOICES = [
  ['Hele dag Frans (blauw)', 'frans', 'frans'],
  ['Hele dag Samantha (rood)', 'samantha', 'samantha'],
  ['Ochtend Frans, vanaf 14:00 Samantha', 'frans', 'samantha'],
  ['Ochtend Samantha, vanaf 14:00 Frans', 'samantha', 'frans']
];

// ctx: { root, sb, esc, run, toast, openDialog, load, getItems, isMissing }
export function mountCoouder(ctx) {
  const { root, sb, esc, run, toast } = ctx;
  let month = null; // 'JJJJ-MM' die nu getoond wordt
  root.innerHTML = `<div class="chips co-vars" role="tablist" aria-label="Varianten">${VARIANTS.map((v, i) => `<button class="chip" role="tab" data-act="var" data-i="${i}">${esc(v.name)}</button>`).join('')}</div>
    <div id="coVar"></div>
    <div id="coNow"></div>
    <div class="co-nav"><button class="btn" data-act="prev" aria-label="Vorige maand">‹</button><h3 id="coMonth"></h3><button class="btn" data-act="next" aria-label="Volgende maand">›</button></div>
    <div class="co-legend"><span class="co-f">Frans</span><span class="co-s">Samantha</span><span class="co-x">● aangepast</span></div>
    <div class="co-grid" id="coGrid"></div>
    <p class="ls-hint">Een dag is bij wie de kinderen die nacht slapen. Op een wisseldag is het vakje schuin gedeeld: linksboven wie ze om 9:00 naar school brengt, rechtsonder wie ze om 14:00 ophaalt. Tik op een dag om hem om te zetten of er een notitie bij te zetten.</p>
    <div id="coList"></div>`;
  const vbox = root.querySelector('#coVar'), now = root.querySelector('#coNow'), grid = root.querySelector('#coGrid'), list = root.querySelector('#coList'), title = root.querySelector('#coMonth');

  function render() {
    const rows = ctx.isMissing() ? [] : ctx.getItems(), t0 = today();
    if (!month) month = (t0 < START ? START : t0).slice(0, 7);
    root.querySelectorAll('[data-act="var"]').forEach(b => b.setAttribute('aria-selected', String(+b.dataset.i === variant)));
    const V = VARIANTS[variant];
    vbox.innerHTML = `<div class="co-why${variant ? ' preview' : ''}"><b>${esc(V.name)}</b> <small>${variant ? 'Voorbeeld, nog niet ingesteld' : esc(V.tag)}</small>
      <ul>${V.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul></div>`;
    // Bovenaan: vandaag en de volgende wissel
    const ref = t0 < START ? START : t0, cur = who(ref, rows);
    let next = null;
    for (let i = 1; i < 120; i++) { const d = addDays(ref, i); if (who(d, rows) !== cur) { next = d; break; } }
    now.innerHTML = `<div class="co-now ${cur === 'frans' ? 'co-f' : 'co-s'}">
      <small>${t0 < START ? 'Start vrijdag 4 december, 14:00' : 'Vandaag'}</small>
      <b>Kinderen bij ${esc(PARENTS[cur])}</b>
      ${next ? `<small>Wissel ${esc(parse(next).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }))} om 14:00: ${esc(PARENTS[who(next, rows)])} haalt ze op${wd(next) <= 4 ? ' bij school' : ''}</small>` : ''}
    </div>${ctx.isMissing() ? '<p class="empty">Aanpassingen kunnen nog niet bewaard worden: de tabel staat nog niet in de database. Het ritme zie je wel.</p>' : ''}`;
    // Maandkalender, maandag eerst
    const first = month + '-01', d0 = parse(first);
    title.textContent = d0.toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' });
    const lead = (d0.getDay() + 6) % 7, len = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate();
    let html = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map(w => `<span class="co-wd">${w}</span>`).join('');
    html += '<span></span>'.repeat(lead);
    for (let i = 0; i < len; i++) {
      const d = addDays(first, i), p = who(d, rows), r = rows.find(x => x.day === d);
      const changed = r && ((PARENTS[r.parent] && r.parent !== base(d)) || PARENTS[r.morning]);
      // Wisseldag: linksboven wie ze 's ochtends had (brengt om 9:00), rechtsonder wie ze om 14:00 ophaalt
      const before = morning(d, rows), sw = !!before && before !== p;
      const split = sw ? ` sw sw-${before ? before[0] : 'x'}${p[0]}` : '';
      const lbl = sw ? (before ? `${PARENTS[before]} brengt om 9:00, ${PARENTS[p]} haalt om 14:00` : `${PARENTS[p]} haalt om 14:00`) : PARENTS[p];
      html += p ? `<button class="co-day ${p === 'frans' ? 'co-f' : 'co-s'}${split}${d === t0 ? ' today' : ''}" data-act="day" data-d="${d}" aria-label="${esc(parse(d).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }))}: ${esc(lbl)}${r?.note ? ', ' + esc(r.note) : ''}">
          <b>${i + 1}</b><small>${sw ? '14:00' : p === 'frans' ? 'F' : 'S'}${changed ? ' ●' : ''}${r?.note ? ' ✎' : ''}</small></button>`
        : `<span class="co-day off"><b>${i + 1}</b></span>`;
    }
    grid.innerHTML = html;
    // Daaronder: de blokken van deze maand, met notities
    const blocks = [];
    for (let i = 0; i < len; i++) {
      const d = addDays(first, i), p = who(d, rows); if (!p) continue;
      const last = blocks[blocks.length - 1];
      if (last && last.p === p) last.to = d; else blocks.push({ p, from: d, to: d });
    }
    const fmt = s => parse(s).toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' });
    const notes = rows.filter(r => r.note && r.day.startsWith(month)).sort((a, b) => (a.day < b.day ? -1 : 1));
    list.innerHTML = blocks.length ? `<div class="group"><h3><span>Blokken deze maand</span></h3>${blocks.map(b =>
      `<p class="co-block ${b.p === 'frans' ? 'co-f' : 'co-s'}"><b>${esc(PARENTS[b.p])}</b> ${esc(fmt(b.from))}${b.to !== b.from ? ' t/m ' + esc(fmt(b.to)) : ''} <small>(${daysBetween(b.from, b.to) + 1} ${b.to !== b.from ? 'dagen' : 'dag'})</small></p>`).join('')}</div>` : '';
    if (notes.length) list.innerHTML += `<div class="group"><h3><span>Notities</span></h3>${notes.map(r => `<p class="co-block"><b>${esc(fmt(r.day))}</b> ${esc(r.note)}</p>`).join('')}</div>`;
  }

  function edit(day) {
    if (ctx.isMissing()) { toast('De database is nog niet klaar voor aanpassingen'); return; }
    const rows = ctx.getItems(), r = rows.find(x => x.day === day);
    const opts = [RITME, ...CHOICES.map(c => c[0])];
    const cur = r && (PARENTS[r.parent] || PARENTS[r.morning]) ? CHOICES.find(c => c[1] === morning(day, rows) && c[2] === who(day, rows)) : null;
    ctx.openDialog({
      title: parse(day).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }),
      fields: [
        { name: 'parent', label: 'Bij wie zijn de kinderen? (wissel altijd om 14:00)', type: 'select', options: opts, value: cur ? cur[0] : RITME },
        { name: 'note', label: 'Notitie (optioneel, bijv. kerstavond of ruil)', value: r?.note || '' }
      ],
      onSave: async v => {
        const c = CHOICES.find(x => x[0] === v.parent), parent = c ? c[2] : null, morningP = c ? c[1] : null;
        const note = (v.note || '').slice(0, 120);
        // Volgens ritme en geen notitie: de uitzondering weghalen
        const ok = !parent && !note
          ? (r ? await run(sb.from('coouder_dagen').delete().eq('day', day), 'Terug naar het ritme') : true)
          : await run(sb.from('coouder_dagen').upsert({ day, parent, morning: morningP, note, updated_at: new Date().toISOString() }), 'Opgeslagen');
        if (ok) { await ctx.load('coouder_dagen'); render(); }
        return ok;
      }
    });
  }

  root.addEventListener('click', ev => {
    const el = ev.target.closest('[data-act]'); if (!el) return;
    const act = el.dataset.act;
    if (act === 'prev' || act === 'next') {
      const d = parse(month + '-01'); d.setMonth(d.getMonth() + (act === 'next' ? 1 : -1));
      const m = iso(d).slice(0, 7); if (m < START.slice(0, 7)) return;
      month = m; render(); return;
    }
    if (act === 'var') { variant = +el.dataset.i; render(); return; }
    if (act === 'day') { if (variant) { toast('Dit is een voorbeeld. Kies "2 op, 2 af" om dagen aan te passen.'); return; } edit(el.dataset.d); }
  });

  return { render };
}
